const dotenv = require('dotenv');

const isConfigured = (endpoint, key) => {
  return Boolean(
    endpoint &&
    key &&
    !endpoint.includes('<seu-recurso>') &&
    key.trim().length > 5
  );
};

const resolveVisionCreds = (customCreds = {}) => {
  dotenv.config({ override: true });

  const endpoint = (customCreds.endpoint || process.env.VISION_ENDPOINT || '').replace(/\/+$/, '');
  const key = (customCreds.key || process.env.VISION_KEY || '').trim();

  return {
    endpoint,
    key,
    configured: isConfigured(endpoint, key)
  };
};

const resolveSpeechCreds = (customCreds = {}) => {
  dotenv.config({ override: true });

  const endpoint = (customCreds.endpoint || process.env.SPEECH_ENDPOINT || '').replace(/\/+$/, '');
  const key = (customCreds.key || process.env.SPEECH_KEY || '').trim();
  const region = (customCreds.region || process.env.SPEECH_REGION || '').trim();

  const configured = Boolean(
    key &&
    key.length > 5 &&
    ((endpoint && !endpoint.includes('<seu-recurso>')) || region)
  );

  return {
    endpoint,
    key,
    region,
    configured
  };
};

const resolveChatCreds = (customCreds = {}) => {
  dotenv.config({ override: true });

  const azureOpenAiEndpoint = (
    customCreds.azureOpenAiEndpoint ||
    process.env.AZURE_OPENAI_ENDPOINT ||
    ''
  ).replace(/\/+$/, '');
  const azureOpenAiKey = (
    customCreds.azureOpenAiKey ||
    process.env.AZURE_OPENAI_KEY ||
    ''
  ).trim();
  const azureOpenAiDeployment = (
    customCreds.azureOpenAiDeployment ||
    process.env.AZURE_OPENAI_DEPLOYMENT ||
    ''
  ).trim();
  const azureOpenAiApiVersion = (
    customCreds.azureOpenAiApiVersion ||
    process.env.AZURE_OPENAI_API_VERSION ||
    '2024-10-21'
  ).trim();

  const geminiKey = (customCreds.geminiKey || process.env.GEMINI_API_KEY || '').trim();
  const geminiModel = (
    customCreds.geminiModel ||
    process.env.GEMINI_MODEL ||
    'gemini-2.5-flash'
  ).trim();

  const openaiKey = (customCreds.openaiKey || process.env.OPENAI_API_KEY || '').trim();
  const openaiModel = (customCreds.openaiModel || process.env.OPENAI_MODEL || 'gpt-4o-mini').trim();
  const openaiBaseUrl = (
    customCreds.openaiBaseUrl ||
    process.env.OPENAI_BASE_URL ||
    'https://api.openai.com/v1'
  ).replace(/\/+$/, '');

  const azureOpenAiConfigured = Boolean(
    isConfigured(azureOpenAiEndpoint, azureOpenAiKey) && azureOpenAiDeployment
  );
  const geminiConfigured = Boolean(geminiKey && geminiKey.length > 10);
  const openaiConfigured = Boolean(openaiKey && openaiKey.length > 10);

  return {
    azureOpenAi: {
      configured: azureOpenAiConfigured,
      endpoint: azureOpenAiEndpoint,
      key: azureOpenAiKey,
      deployment: azureOpenAiDeployment,
      apiVersion: azureOpenAiApiVersion
    },
    gemini: {
      configured: geminiConfigured,
      key: geminiKey,
      model: geminiModel
    },
    openai: {
      configured: openaiConfigured,
      key: openaiKey,
      model: openaiModel,
      baseUrl: openaiBaseUrl
    }
  };
};

module.exports = {
  resolveVisionCreds,
  resolveSpeechCreds,
  resolveChatCreds
};
