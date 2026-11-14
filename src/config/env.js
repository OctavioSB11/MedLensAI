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

module.exports = {
  resolveVisionCreds,
  resolveSpeechCreds
};
