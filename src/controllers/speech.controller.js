const { fast_transcription, text_to_speech } = require('../services/speech.service');

const escapeXml = (text) =>
  String(text || '').replace(/[<>&'"]/g, (char) => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    "'": '&apos;',
    '"': '&quot;'
  }[char]));

const extractSpeechHeaders = (req) => ({
  endpoint: req.headers['x-speech-endpoint'] || req.body?.speechEndpoint,
  key: req.headers['x-speech-key'] || req.body?.speechKey,
  region: req.headers['x-speech-region'] || req.body?.speechRegion
});

const transcribeAudio = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Nenhum arquivo de áudio enviado no campo "audio".' });
    }

    const locales = req.body.locales
      ? req.body.locales.split(',').map((locale) => locale.trim())
      : ['pt-BR'];

    const definition = { locales };
    const customCreds = extractSpeechHeaders(req);

    const result = await fast_transcription(
      req.file.buffer,
      req.file.originalname || 'audio.wav',
      definition,
      req.file.mimetype || 'audio/wav',
      customCreds
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const synthesizeSpeech = async (req, res, next) => {
  try {
    const {
      text,
      locale = 'pt-BR',
      voice = 'pt-BR-FranciscaNeural',
      rate = '0%',
      outputFormat = 'audio-16khz-128kbitrate-mono-mp3'
    } = req.body;

    if (!text || !String(text).trim()) {
      return res.status(400).json({ error: 'O campo "text" é obrigatório para síntese de voz.' });
    }

    const cleanText = escapeXml(text);
    const prosodyRate =
      rate && rate !== '0%' && rate !== '1.0' && rate !== 1
        ? `<prosody rate='${escapeXml(rate)}'>${cleanText}</prosody>`
        : cleanText;

    const ssml = `<speak version='1.0' xml:lang='${escapeXml(locale)}'><voice xml:lang='${escapeXml(locale)}' name='${escapeXml(voice)}'>${prosodyRate}</voice></speak>`;

    const customCreds = extractSpeechHeaders(req);
    const audio = await text_to_speech(ssml, outputFormat, customCreds);

    res.set('Content-Type', 'audio/mpeg');
    res.send(Buffer.from(audio));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  transcribeAudio,
  synthesizeSpeech
};
