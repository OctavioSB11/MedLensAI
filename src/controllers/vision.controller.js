const { document_intelligence, image_analysis } = require('../services/vision.service');

const extractVisionHeaders = (req) => ({
  endpoint: req.headers['x-vision-endpoint'] || req.body?.visionEndpoint,
  key: req.headers['x-vision-key'] || req.body?.visionKey
});

const analyzeDocument = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Nenhum arquivo enviado no campo "file".' });
    }
    const customCreds = extractVisionHeaders(req);
    const result = await document_intelligence(req.file.buffer, customCreds);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const analyzeImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Nenhuma imagem enviada no campo "file".' });
    }
    const customCreds = extractVisionHeaders(req);
    const result = await image_analysis(req.file.buffer, customCreds);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  analyzeDocument,
  analyzeImage
};
