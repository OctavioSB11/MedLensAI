const axios = require('axios');
const { resolveVisionCreds } = require('../config/env');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Extrai texto e estrutura de imagens e documentos usando:
 * 1) Azure AI Vision 4.0 Read API (instantâneo para imagens como JPG, PNG, JFIF, WEBP)
 * 2) Azure Document Intelligence (prebuilt-layout para PDFs/documentos quando o recurso suporta)
 * 3) Azure Vision v3.2 Read API (fallback universal para PDFs e imagens em recursos Computer Vision)
 */
const document_intelligence = async (fileBuffer, customCreds = {}) => {
  const { endpoint, key, configured } = resolveVisionCreds(customCreds);

  if (!configured) {
    const error = new Error(
      'Recurso Azure AI Vision / Document Intelligence não configurado no .env (VISION_ENDPOINT / VISION_KEY).'
    );
    error.status = 400;
    error.code = 'VISION_NOT_CONFIGURED';
    throw error;
  }

  const isPdf =
    fileBuffer &&
    fileBuffer.length > 4 &&
    fileBuffer.slice(0, 4).toString('ascii') === '%PDF';

  // 1. Se for imagem (receita médica, exame em foto, bula), usa Azure AI Vision 4.0 Read para resposta instantânea (< 1s)
  if (!isPdf) {
    try {
      const visionReadResult = await image_analysis(fileBuffer, { endpoint, key });
      if (visionReadResult && typeof visionReadResult.extractedText === 'string') {
        const lines = visionReadResult.extractedText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);

        return {
          status: 'succeeded',
          service: 'Azure AI Vision 4.0 (OCR Read + Image Analysis)',
          content: visionReadResult.extractedText,
          caption: visionReadResult.caption,
          tags: visionReadResult.tags,
          pages: 1,
          tables: [],
          paragraphs: lines.map((line) => ({ role: 'body', content: line })),
          analyzeResult: {
            content: visionReadResult.extractedText,
            pages: [{ pageNumber: 1 }],
            paragraphs: lines.map((line) => ({ content: line }))
          }
        };
      }
    } catch (visionErr) {
      console.warn('Fallback de Image Analysis 4.0 para Document Intelligence / Read v3.2:', visionErr.message);
    }
  }

  // 2. Tenta o endpoint Document Intelligence (prebuilt-layout)
  try {
    const docIntUrl = `${endpoint}/documentintelligence/documentModels/prebuilt-layout:analyze`;
    const options = {
      method: 'POST',
      url: docIntUrl,
      params: {
        features: 'ocr.highResolution,ocr.formula,ocr.font',
        'api-version': '2024-11-30'
      },
      headers: {
        'Content-Type': 'application/octet-stream',
        'Ocp-Apim-Subscription-Key': key
      },
      data: fileBuffer
    };

    const { data, headers, status } = await axios.request(options);

    if (status !== 202) {
      return data;
    }

    return await document_intelligence_response(headers['operation-location'], key);
  } catch (docIntErr) {
    const status = docIntErr.response?.status;
    if (status === 401 || status === 404 || status === 400) {
      return await vision_v32_read(fileBuffer, endpoint, key);
    }
    throw docIntErr;
  }
};

/**
 * Fallback oficial Azure Computer Vision v3.2 Read API (Suporta PDFs e Imagens)
 */
const vision_v32_read = async (fileBuffer, endpoint, key) => {
  const url = `${endpoint}/vision/v3.2/read/analyze`;
  const { headers } = await axios.post(url, fileBuffer, {
    headers: {
      'Content-Type': 'application/octet-stream',
      'Ocp-Apim-Subscription-Key': key
    }
  });

  const operationUrl = headers['operation-location'];
  if (!operationUrl) {
    throw new Error('Cabeçalho operation-location não retornado pelo Azure Vision Read v3.2');
  }

  let attempts = 0;
  await delay(1200);

  while (attempts < 25) {
    const { data } = await axios.get(operationUrl, {
      headers: { 'Ocp-Apim-Subscription-Key': key }
    });

    if (data.status === 'succeeded') {
      const readResults = data.analyzeResult?.readResults || [];
      const allLines = [];
      for (const page of readResults) {
        for (const line of page.lines || []) {
          allLines.push(line.text);
        }
      }
      const fullText = allLines.join('\n');
      return {
        status: 'succeeded',
        service: 'Azure Computer Vision Read v3.2 (OCR)',
        content: fullText,
        pages: readResults.length,
        tables: [],
        paragraphs: allLines.map((l) => ({ role: 'body', content: l })),
        analyzeResult: {
          content: fullText,
          readResults
        }
      };
    }

    if (data.status === 'failed') {
      throw new Error('Falha ao processar OCR no Azure Vision Read v3.2');
    }

    await delay(1000);
    attempts++;
  }

  throw new Error('Tempo limite excedido no Azure Vision Read v3.2');
};

const document_intelligence_response = async (url, key) => {
  const options = {
    method: 'GET',
    url,
    headers: {
      'Ocp-Apim-Subscription-Key': key
    }
  };

  let attempts = 0;
  await delay(2000);

  while (attempts < 25) {
    const { data } = await axios.request(options);

    if (data.status === 'succeeded') {
      const analyzeResult = data.analyzeResult || {};
      return {
        status: 'succeeded',
        service: 'Azure AI Document Intelligence',
        content: analyzeResult.content || '',
        pages: (analyzeResult.pages || []).length,
        tables: (analyzeResult.tables || []).map((t) => ({
          rowCount: t.rowCount,
          columnCount: t.columnCount,
          cells: (t.cells || []).map((c) => ({
            rowIndex: c.rowIndex,
            columnIndex: c.columnIndex,
            kind: c.kind || 'content',
            content: c.content
          }))
        })),
        paragraphs: (analyzeResult.paragraphs || []).map((p) => ({
          role: p.role || 'body',
          content: p.content
        })),
        analyzeResult
      };
    }

    if (data.status === 'failed') {
      const error = new Error('Falha ao analisar o documento no Azure Document Intelligence');
      error.status = 502;
      error.details = data;
      throw error;
    }

    await delay(1500);
    attempts++;
  }

  const error = new Error('Tempo limite excedido ao aguardar a análise do documento');
  error.status = 504;
  throw error;
};

/**
 * Azure AI Vision 4.0 - Image Analysis (Caption, Read/OCR rápido, Tags, Objects)
 */
const image_analysis = async (fileBuffer, customCreds = {}) => {
  const { endpoint, key, configured } = resolveVisionCreds(customCreds);

  if (!configured) {
    const error = new Error(
      'Recurso Azure AI Vision não configurado no .env (VISION_ENDPOINT / VISION_KEY).'
    );
    error.status = 400;
    error.code = 'VISION_NOT_CONFIGURED';
    throw error;
  }

  const url = `${endpoint}/computervision/imageanalysis:analyze`;

  const parseVision4Response = (data, serviceLabel) => {
    const caption = data.captionResult
      ? { text: data.captionResult.text, confidence: data.captionResult.confidence }
      : null;

    const tags = (data.tagsResult?.values || []).map((t) => ({
      name: t.name,
      confidence: t.confidence
    }));

    const objects = (data.objectsResult?.values || []).map((o) => ({
      name: o.tags?.[0]?.name || 'objeto',
      confidence: o.tags?.[0]?.confidence || 0,
      boundingBox: o.boundingBox
    }));

    const readLines = [];
    if (data.readResult?.blocks) {
      for (const block of data.readResult.blocks) {
        for (const line of block.lines || []) {
          readLines.push(line.text);
        }
      }
    }

    return {
      service: serviceLabel,
      caption,
      tags,
      objects,
      extractedText: readLines.join('\n'),
      raw: data
    };
  };

  try {
    const { data } = await axios.request({
      method: 'POST',
      url,
      params: {
        'api-version': '2024-02-01',
        features: 'caption,read,tags,objects'
      },
      headers: {
        'Content-Type': 'application/octet-stream',
        'Ocp-Apim-Subscription-Key': key
      },
      data: fileBuffer
    });

    return parseVision4Response(data, 'Azure AI Vision 4.0 (Caption + Read + Tags + Objects)');
  } catch (err) {
    if (err.response && (err.response.status === 400 || err.response.status === 422)) {
      const { data } = await axios.request({
        method: 'POST',
        url,
        params: {
          'api-version': '2024-02-01',
          features: 'read,tags,objects'
        },
        headers: {
          'Content-Type': 'application/octet-stream',
          'Ocp-Apim-Subscription-Key': key
        },
        data: fileBuffer
      });

      return parseVision4Response(data, 'Azure AI Vision 4.0 (Read OCR + Tags + Objects)');
    }
    throw err;
  }
};

module.exports = { document_intelligence, image_analysis, resolveVisionCreds };
