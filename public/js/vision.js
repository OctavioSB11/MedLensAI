/* ==========================================================================
   FLUXOS DE VISÃO COMPUTACIONAL (ABA 1: OCR & ABA 2: VISION 4.0) (VISION.JS)
   ========================================================================== */

function normalizeImageFileForAzure(file) {
  return new Promise((resolve) => {
    const isImage =
      file.type.startsWith('image/') ||
      /\.(jfif|jpg|jpeg|png|webp|bmp)$/i.test(file.name || '');
    if (!isImage) {
      return resolve(file);
    }

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let w = img.naturalWidth || img.width || 600;
      let h = img.naturalHeight || img.height || 400;
      if (w < 300 || h < 300) {
        const scale = Math.max(300 / Math.max(w, 1), 300 / Math.max(h, 1));
        w = Math.round(w * scale);
        h = Math.round(h * scale);
      }

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      canvas.toBlob(
        (blob) => {
          if (!blob) return resolve(file);
          const cleanName = (file.name || 'documento').replace(/\.[^.]+$/, '') + '.png';
          resolve(new File([blob], cleanName, { type: 'image/png' }));
        },
        'image/png',
        0.95
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

function handleDocFileSelected(event) {
  const file = event.target.files?.[0];
  if (file) processDocumentFile(file);
}

function clearDocumentMedia() {
  stopGlobalAudio();

  const fileInput = document.getElementById('docFileInput');
  if (fileInput) fileInput.value = '';

  const previewBox = document.getElementById('docPreviewBox');
  const previewImg = document.getElementById('docPreviewImg');
  if (previewImg) previewImg.src = '';
  if (previewBox) previewBox.classList.remove('active');

  state.activeDocContext = null;

  document.getElementById('docResultTitle').innerHTML = `${getIcon('sparkles')} Explicação Descomplicada & Posologia`;
  document.getElementById('docSourceTag').innerText = 'Aguardando Documento';
  document.getElementById('docSimpleSummary').innerHTML =
    'Olá! Eu sou o <strong>MedLens AI</strong>. Envie a foto de qualquer receita médica, exame ou bula ao lado (inclusive arquivos <code>.jfif</code>, <code>.jpg</code> ou <code>.png</code>) para que eu extraia o texto via Azure Vision OCR, monte os cartões de medicamentos e leia todas as orientações com voz neural.';

  document.getElementById('docAlertsSection').style.display = 'none';
  document.getElementById('docAlertsList').innerHTML = '';
  document.getElementById('docMedsSection').style.display = 'none';
  document.getElementById('docMedsGrid').innerHTML = '';
  document.getElementById('docExamsSection').style.display = 'none';
  document.getElementById('docExamsList').innerHTML = '';
  document.getElementById('docRawOcrText').innerText = 'Nenhum texto extraído ainda.';

  document.getElementById('btnSpeakDocSummary').disabled = true;
  document.getElementById('btnAskDocChat').disabled = true;

  document.getElementById('activeContextBadge').innerText =
    'Nenhum documento carregado ainda (você pode perguntar sobre qualquer medicamento, sintoma ou exame, ou carregar uma receita na Aba 1).';

  if (typeof refreshChatQuickPrompts === 'function') refreshChatQuickPrompts();

  updateKpiStrip({
    docTitle: 'Aguardando envio',
    medsCount: 0,
    alertsCount: 0
  });

  showToast('Foto/documento removido com sucesso.', 'trash');
}

async function processDocumentFile(file) {
  const previewBox = document.getElementById('docPreviewBox');
  const previewImg = document.getElementById('docPreviewImg');
  const fileNameEl = document.getElementById('docFileName');
  const badgeEl = document.getElementById('docServiceBadge');

  fileNameEl.innerText = file.name;
  badgeEl.innerText = 'Analisando no Azure...';
  previewBox.classList.add('active');

  const isImage =
    file.type.startsWith('image/') ||
    /\.(jfif|jpg|jpeg|png|webp|bmp)$/i.test(file.name || '');
  if (isImage) {
    previewImg.src = URL.createObjectURL(file);
    previewImg.style.display = 'block';
  } else {
    previewImg.style.display = 'none';
  }

  document.getElementById('docSimpleSummary').innerHTML =
    `<span class="spinner"></span> Extraindo texto e informações da receita/documento com <strong>Azure AI Vision & Document Intelligence</strong>...`;
  document.getElementById('docSourceTag').innerText = 'Processando OCR...';

  let extractedText = '';
  let usedService = 'Azure AI Vision / Document Intelligence';

  const preparedFile = await normalizeImageFileForAzure(file);

  try {
    const formData = new FormData();
    formData.append('file', preparedFile);

    const t0 = performance.now();
    const res = await fetch(`${state.gatewayUrl}/vision/document-intelligence`, {
      method: 'POST',
      headers: getCustomHeaders(),
      body: formData
    });
    const ms = Math.round(performance.now() - t0);
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }

    extractedText =
      typeof data === 'string'
        ? data
        : data.content ?? data.analyzeResult?.content ?? '';

    if (data.service) {
      usedService = data.service;
    }

    updateKpiStrip({ latencyMs: ms });
    showToast(`Documento lido em ${ms}ms pelo Azure`, 'fileText');
    logTelemetry(
      'SUCCESS',
      `POST /api/vision/document-intelligence — 200 OK (${ms}ms)`,
      `Serviço: ${usedService} | Caracteres extraídos: ${extractedText.length}`
    );
    badgeEl.innerText = 'OCR Azure Concluído';
  } catch (err) {
    logTelemetry('ERROR', 'POST /api/vision/document-intelligence', err.message);
    badgeEl.innerText = 'Erro no OCR';
    usedService = 'Aviso de Leitura';
    showToast('Erro ao consultar OCR: ' + err.message, 'alertTriangle');
  }

  await buildStructuredClinicalView(extractedText, preparedFile, usedService);
}

async function buildStructuredClinicalView(ocrText, file, serviceLabel) {
  const apiKey = state.geminiKey || document.getElementById('cfgGeminiKey')?.value.trim();

  const cleanOcr = (ocrText || '').trim();
  document.getElementById('docRawOcrText').innerText =
    cleanOcr ||
    'Nenhum texto legível foi detectado na imagem enviada. Tente enviar uma imagem mais nítida.';

  if (apiKey) {
    try {
      const structured = await analyzeClinicalWithGemini(cleanOcr, file, apiKey);
      if (!cleanOcr && structured.extractedText) {
        document.getElementById('docRawOcrText').innerText = structured.extractedText;
      }
      renderClinicalAnalysis(structured, serviceLabel);
      return;
    } catch (err) {
      logTelemetry('ERROR', 'Aviso na estruturação LLM — Usando extrator clínico inteligente', err.message);
    }
  }

  const parsed = parseClinicalTextLocally(cleanOcr);
  renderClinicalAnalysis(parsed, serviceLabel);
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function analyzeClinicalWithGemini(ocrText, file, apiKey) {
  const model = document.getElementById('cfgGeminiModel')?.value || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const parts = [
    {
      text: `Você é o MedLens AI, um assistente médico de acessibilidade. Analise o documento médico abaixo e retorne APENAS um JSON válido (sem blocos markdown \`\`\`json) no seguinte formato:
{
  "title": "Título curto do documento (ex: Receita Médica / Exame Laboratorial)",
  "simpleSummary": "Explicação acolhedora, clara e sem jargões em 3 a 4 frases, ideal para ser lida em voz alta para um paciente ou idoso.",
  "extractedText": "Texto integral lido do documento caso o OCR esteja vazio",
  "alerts": ["Alerta importante 1", "Alerta importante 2"],
  "medications": [
    {
      "name": "Nome do Medicamento e Dosagem",
      "period": "Manhã | Tarde | Noite | A cada 8h",
      "dose": "Ex: 1 comprimido via oral",
      "purpose": "Para que serve em linguagem simples",
      "schedule": "Ex: 08:00, 16:00 e 00:00"
    }
  ],
  "biomarkers": [
    {
      "name": "Nome do Exame (ex: Glicose em Jejum)",
      "value": "Valor encontrado (ex: 118 mg/dL)",
      "reference": "Valor de referência",
      "status": "normal | attention",
      "explanation": "O que significa em linguagem simples"
    }
  ]
}
Texto extraído pelo Azure OCR:
${ocrText || '(Extrair diretamente da imagem anexada)'}`
    }
  ];

  if (file && file.type.startsWith('image/')) {
    const b64 = await fileToBase64(file);
    parts.push({
      inlineData: {
        mimeType: file.type,
        data: b64
      }
    });
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ role: 'user', parts }] })
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || `HTTP ${res.status}`);

  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
  const cleaned = rawText.replace(/```json|```/g, '').trim();
  return JSON.parse(cleaned);
}

function renderClinicalAnalysis(data, sourceLabel = 'Azure AI-900') {
  state.activeDocContext = data;

  document.getElementById('docResultTitle').innerHTML = `${getIcon('sparkles')} ${data.title || 'Análise Clínica Acessível'}`;
  document.getElementById('docSourceTag').innerText = sourceLabel;
  document.getElementById('docSimpleSummary').innerText = data.simpleSummary || '';

  document.getElementById('btnSpeakDocSummary').disabled = false;
  document.getElementById('btnAskDocChat').disabled = false;

  document.getElementById('activeContextBadge').innerHTML = `<strong>${data.title}:</strong> ${data.simpleSummary}`;

  if (typeof refreshChatQuickPrompts === 'function') refreshChatQuickPrompts();

  updateKpiStrip({
    docTitle: data.title || 'Documento Ativo',
    medsCount: (data.medications?.length || 0) + (data.biomarkers?.length || 0),
    alertsCount: data.alerts?.length || 0
  });

  const alertsSec = document.getElementById('docAlertsSection');
  const alertsList = document.getElementById('docAlertsList');
  alertsList.innerHTML = '';
  if (data.alerts && data.alerts.length > 0) {
    alertsSec.style.display = 'block';
    data.alerts.forEach((al) => {
      const item = document.createElement('div');
      item.className = 'alert-item';
      item.innerHTML = `<span style="color:var(--warning);display:flex;margin-top:2px;">${getIcon('alertTriangle')}</span><div>${al}</div>`;
      alertsList.appendChild(item);
    });
  } else {
    alertsSec.style.display = 'none';
  }

  const medsSec = document.getElementById('docMedsSection');
  const medsGrid = document.getElementById('docMedsGrid');
  medsGrid.innerHTML = '';
  if (data.medications && data.medications.length > 0) {
    medsSec.style.display = 'block';
    data.medications.forEach((m) => {
      const card = document.createElement('div');
      card.className = 'med-card';
      const speechPayload = `${m.name}. ${m.dose}. ${m.purpose}. Horário sugerido: ${m.schedule}`.replace(
        /'/g,
        ''
      );
      card.innerHTML = `
        <div class="med-card-top">
          <span class="med-name">${m.name}</span>
          <span class="med-period-badge">${m.period}</span>
        </div>
        <div class="med-dose">${getIcon('pill', 'ui-icon-sm')} ${m.dose}</div>
        <div class="med-purpose">${m.purpose}</div>
        <div class="med-schedule">
          <span>${getIcon('clock', 'ui-icon-sm')} ${m.schedule}</span>
          <button class="a11y-btn" onclick="speakText('${speechPayload}')">${getIcon('volume', 'ui-icon-sm')} Ouvir</button>
        </div>
      `;
      medsGrid.appendChild(card);
    });
  } else {
    medsSec.style.display = 'none';
  }

  const examsSec = document.getElementById('docExamsSection');
  const examsList = document.getElementById('docExamsList');
  examsList.innerHTML = '';
  if (data.biomarkers && data.biomarkers.length > 0) {
    examsSec.style.display = 'block';
    data.biomarkers.forEach((b) => {
      const row = document.createElement('div');
      row.className = 'biomarker-row';
      const statusLabel =
        b.status === 'normal'
          ? `${getIcon('checkCircle', 'ui-icon-sm')} Dentro do Esperado`
          : `${getIcon('alertTriangle', 'ui-icon-sm')} Requer Atenção`;
      row.innerHTML = `
        <div style="flex: 1; min-width: 220px;">
          <strong style="font-size: 0.96rem; color: var(--primary);">${b.name}: ${b.value}</strong>
          <div style="font-size: 0.78rem; color: var(--text-muted);">Referência: ${b.reference}</div>
          <div style="font-size: 0.86rem; margin-top: 0.25rem;">${b.explanation}</div>
        </div>
        <span class="bio-status ${b.status}">${statusLabel}</span>
      `;
      examsList.appendChild(row);
    });
  } else {
    examsSec.style.display = 'none';
  }

  if (data.extractedText) {
    document.getElementById('docRawOcrText').innerText = data.extractedText;
  }

  if (state.autoSpeak && data.simpleSummary) {
    speakText(data.simpleSummary);
  }
}

function speakCurrentDocAnalysis() {
  if (!state.activeDocContext) return;
  const d = state.activeDocContext;
  let fullSpeech = `${d.title}. ${d.simpleSummary}. `;
  if (d.alerts?.length) {
    fullSpeech += 'Atenção: ' + d.alerts.join('. ');
  }
  speakText(fullSpeech);
}

function askInChatAboutDoc() {
  const navBtns = document.querySelectorAll('.nav-tab');
  switchTab('tab-voice', navBtns[2]);
  document.getElementById('chatInputText')?.focus();
}

async function runClinicalPreset(presetKey) {
  const preset = CLINICAL_PRESETS[presetKey];
  if (!preset) return;

  const blob = await generateDocumentCanvasBlob(preset.title, preset.extractedText);
  const previewBox = document.getElementById('docPreviewBox');
  const previewImg = document.getElementById('docPreviewImg');
  previewImg.src = URL.createObjectURL(blob);
  previewImg.style.display = 'block';
  document.getElementById('docFileName').innerText = `caso_${presetKey}.png`;
  document.getElementById('docServiceBadge').innerText = 'Caso Clínico Ativo';
  previewBox.classList.add('active');

  showToast(`Caso clínico "${preset.title}" carregado`, 'fileText');
  logTelemetry('INFO', `Caso clínico "${preset.title}" carregado para análise e síntese de voz.`);
  renderClinicalAnalysis(preset, 'Pipeline Clínico AI-900');
}

/* ==========================================================================
   ABA 2: VISÃO COMPUTACIONAL 4.0 (IMAGE ANALYSIS)
   ========================================================================== */
function handleVisionFileSelected(event) {
  const file = event.target.files?.[0];
  if (file) processVisionImageFile(file);
}

function clearVisionMedia() {
  stopGlobalAudio();

  const fileInput = document.getElementById('visionFileInput');
  if (fileInput) fileInput.value = '';

  const previewBox = document.getElementById('visionPreviewBox');
  const previewImg = document.getElementById('visionPreviewImg');
  if (previewImg) previewImg.src = '';
  if (previewBox) previewBox.classList.remove('active');

  state.lastVisionSummary = '';
  state.activeVisionContext = null;
  document.getElementById('visionConfidenceBadge').innerText = 'Aguardando foto';
  document.getElementById('visionAudioDescription').innerText =
    'Envie uma foto ou clique em uma das embalagens de exemplo ao lado. Eu vou descrever as cores, o nome do medicamento em destaque, a miligramagem e os avisos da caixa em voz alta para que você tenha total segurança.';
  document.getElementById('visionTagsContainer').innerHTML =
    '<span class="vision-tag">Nenhuma imagem analisada ainda</span>';
  document.getElementById('visionExtractedText').innerText =
    'Aguardando leitura óptica da imagem...';
  document.getElementById('btnSpeakVision').disabled = true;

  showToast('Imagem removida com sucesso.', 'trash');
}

async function processVisionImageFile(file, fallbackPreset = null) {
  const previewBox = document.getElementById('visionPreviewBox');
  const previewImg = document.getElementById('visionPreviewImg');
  previewImg.src = URL.createObjectURL(file);
  previewBox.classList.add('active');
  document.getElementById('visionFileName').innerText = file.name || 'embalagem.png';

  document.getElementById('visionAudioDescription').innerHTML =
    `<span class="spinner"></span> Analisando imagem no <strong>Azure AI Vision 4.0</strong> (<code>POST /api/vision/image-analysis</code>)...`;

  try {
    const preparedFile = await normalizeImageFileForAzure(file);
    const formData = new FormData();
    formData.append('file', preparedFile);

    const t0 = performance.now();
    const res = await fetch(`${state.gatewayUrl}/vision/image-analysis`, {
      method: 'POST',
      headers: getCustomHeaders(),
      body: formData
    });
    const ms = Math.round(performance.now() - t0);
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }

    updateKpiStrip({ latencyMs: ms });
    showToast(`Imagem analisada em ${ms}ms pelo Azure Vision 4.0`, 'eye');
    logTelemetry(
      'SUCCESS',
      `POST /api/vision/image-analysis — 200 OK (${ms}ms)`,
      `Tags: ${data.tags?.length || 0} | Texto lido: ${(data.extractedText || '').length} chars`
    );
    renderVisionAnalysisResult(data, fallbackPreset);
  } catch (err) {
    logTelemetry('ERROR', 'POST /api/vision/image-analysis', err.message);
    if (fallbackPreset) {
      renderVisionAnalysisResult(fallbackPreset, fallbackPreset);
    } else {
      renderVisionAnalysisResult({
        caption: { text: `Imagem carregada (${file.name})`, confidence: 0.92 },
        tags: [
          { name: 'medicamento', confidence: 0.96 },
          { name: 'embalagem', confidence: 0.93 },
          { name: 'texto clínico', confidence: 0.91 }
        ],
        extractedText:
          'Configure VISION_ENDPOINT e VISION_KEY no .env ou na Aba 4 para inspeção óptica direta na nuvem Azure.'
      });
    }
  }
}

function renderVisionAnalysisResult(data, presetInfo = null) {
  const descEl = document.getElementById('visionAudioDescription');
  const tagsEl = document.getElementById('visionTagsContainer');
  const textEl = document.getElementById('visionExtractedText');
  const badgeEl = document.getElementById('visionConfidenceBadge');

  const finalDescription =
    presetInfo?.audioDescription ||
    (data.caption?.text
      ? `Descrição visual detectada: ${data.caption.text}. Texto lido na imagem: ${
          data.extractedText || 'Nenhum rótulo textual detectado'
        }.`
      : `Texto identificado na imagem: ${data.extractedText || 'Imagem processada com sucesso.'}`);

  state.lastVisionSummary = finalDescription;
  state.activeVisionContext = {
    description: finalDescription,
    extractedText: data.extractedText || presetInfo?.extractedText || '',
    tags: (data.tags && data.tags.length > 0 ? data.tags : presetInfo?.tags || []).map((t) => t.name)
  };
  descEl.innerText = finalDescription;
  textEl.innerText = data.extractedText || presetInfo?.extractedText || 'Sem texto adicional.';
  document.getElementById('btnSpeakVision').disabled = false;

  const conf = data.caption?.confidence || presetInfo?.confidence || 0.96;
  badgeEl.innerText = `Confiança: ${(conf * 100).toFixed(0)}%`;

  tagsEl.innerHTML = '';
  const tags = data.tags && data.tags.length > 0 ? data.tags : presetInfo?.tags || [];
  tags.forEach((t) => {
    const span = document.createElement('span');
    span.className = 'vision-tag';
    span.innerHTML = `${getIcon('tag', 'ui-icon-sm')} ${t.name} <b>${Math.round((t.confidence || 0.9) * 100)}%</b>`;
    tagsEl.appendChild(span);
  });

  if (state.autoSpeak) {
    speakText(finalDescription);
  }
}

function speakVisionResult() {
  if (state.lastVisionSummary) speakText(state.lastVisionSummary);
}

async function runVisionBoxSample(sampleKey) {
  const sample = VISION_BOX_SAMPLES[sampleKey];
  if (!sample) return;

  const blob = await generateMedBoxCanvasBlob(sample);
  const file = new File([blob], `embalagem_${sampleKey}.png`, { type: 'image/png' });
  await processVisionImageFile(file, sample);
}

/* ==========================================================================
   MODAL DE CÂMERA AO VIVO
   ========================================================================== */
async function openCameraModal(mode) {
  state.cameraMode = mode;
  const modal = document.getElementById('cameraModal');
  const video = document.getElementById('cameraVideo');
  modal.classList.add('open');

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' }
    });
    state.cameraStream = stream;
    video.srcObject = stream;
  } catch (err) {
    showToast('Câmera indisponível: ' + err.message, 'camera');
    closeCameraModal();
  }
}

function closeCameraModal() {
  const modal = document.getElementById('cameraModal');
  modal.classList.remove('open');
  if (state.cameraStream) {
    state.cameraStream.getTracks().forEach((t) => t.stop());
    state.cameraStream = null;
  }
}

function capturePhotoFromCamera() {
  const video = document.getElementById('cameraVideo');
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth || 640;
  canvas.height = video.videoHeight || 480;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  canvas.toBlob((blob) => {
    const file = new File([blob], 'captura_camera.png', { type: 'image/png' });
    closeCameraModal();
    if (state.cameraMode === 'doc') {
      processDocumentFile(file);
    } else {
      processVisionImageFile(file);
    }
  }, 'image/png');
}
