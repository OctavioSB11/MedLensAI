const { resolveVisionCreds, resolveSpeechCreds } = require('../config/env');

const getHealthStatus = (req, res) => {
  const vision = resolveVisionCreds({
    endpoint: req.headers['x-vision-endpoint'],
    key: req.headers['x-vision-key']
  });

  const speech = resolveSpeechCreds({
    endpoint: req.headers['x-speech-endpoint'],
    key: req.headers['x-speech-key'],
    region: req.headers['x-speech-region']
  });

  res.json({
    status: 'ok',
    project: 'MedLens AI - Projeto Integrador AI-900',
    timestamp: new Date().toISOString(),
    services: {
      vision: {
        configured: vision.configured,
        endpoint: vision.configured ? vision.endpoint : null,
        capabilities: ['document-intelligence', 'image-analysis', 'vision-v3.2-read']
      },
      speech: {
        configured: speech.configured,
        region: speech.region || null,
        capabilities: ['fast-transcription', 'text-to-speech']
      }
    }
  });
};

module.exports = { getHealthStatus };
