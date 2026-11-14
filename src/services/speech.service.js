const axios = require('axios');
const { resolveSpeechCreds } = require('../config/env');

const fast_transcription = async (fileBuffer, fileName, definition, mimeType = 'audio/wav', customCreds = {}) => {
  const { endpoint, key, region, configured } = resolveSpeechCreds(customCreds);

  if (!configured) {
    const error = new Error(
      'Recurso Azure AI Speech não configurado no .env (SPEECH_ENDPOINT / SPEECH_KEY / SPEECH_REGION).'
    );
    error.status = 400;
    error.code = 'SPEECH_NOT_CONFIGURED';
    throw error;
  }

  const baseEndpoint = endpoint || `https://${region}.api.cognitive.microsoft.com`;
  const url = `${baseEndpoint}/speechtotext/transcriptions:transcribe`;

  const form = new FormData();
  const safeName = fileName || 'recording.wav';
  form.append('audio', new Blob([fileBuffer], { type: mimeType || 'audio/wav' }), safeName);
  form.append('definition', JSON.stringify(definition));

  const options = {
    method: 'POST',
    url,
    params: {
      'api-version': '2024-11-15'
    },
    headers: {
      'Ocp-Apim-Subscription-Key': key
    },
    data: form
  };

  const { data } = await axios.request(options);
  return data;
};

const text_to_speech = async (ssml, outputFormat, customCreds = {}) => {
  const { key, region, configured } = resolveSpeechCreds(customCreds);

  if (!configured || !region) {
    const error = new Error(
      'Recurso Azure AI Speech (SPEECH_KEY / SPEECH_REGION) não configurado.'
    );
    error.status = 400;
    error.code = 'SPEECH_NOT_CONFIGURED';
    throw error;
  }

  const url = `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`;

  const options = {
    method: 'POST',
    url,
    headers: {
      'Ocp-Apim-Subscription-Key': key,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': outputFormat,
      'User-Agent': 'medlens-ai900-gateway'
    },
    data: ssml,
    responseType: 'arraybuffer'
  };

  const { data } = await axios.request(options);
  return data;
};

module.exports = { fast_transcription, text_to_speech, resolveSpeechCreds };
