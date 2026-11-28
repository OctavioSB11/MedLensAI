const { resolveVisionCreds, resolveSpeechCreds, resolveChatCreds } = require('../config/env');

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

  const chat = resolveChatCreds({
    geminiKey: req.headers['x-gemini-key'],
    geminiModel: req.headers['x-gemini-model']
  });

  const activeChatProvider = chat.azureOpenAi.configured
    ? `Azure OpenAI (${chat.azureOpenAi.deployment})`
    : chat.gemini.configured
    ? `Google Gemini (${chat.gemini.model})`
    : chat.openai.configured
    ? `OpenAI (${chat.openai.model})`
    : 'Motor Clínico Híbrido + Enciclopédia Médica PT';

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
      },
      chat: {
        configured: true,
        provider: activeChatProvider,
        capabilities: ['contextual-qa', 'drug-interactions', 'medical-encyclopedia']
      }
    }
  });
};

module.exports = { getHealthStatus };
