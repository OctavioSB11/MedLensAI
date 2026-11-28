const { generateChatReply } = require('../services/chat.service');

const extractChatHeaders = (req) => ({
  azureOpenAiEndpoint:
    req.headers['x-azure-openai-endpoint'] || req.body?.azureOpenAiEndpoint,
  azureOpenAiKey: req.headers['x-azure-openai-key'] || req.body?.azureOpenAiKey,
  azureOpenAiDeployment:
    req.headers['x-azure-openai-deployment'] || req.body?.azureOpenAiDeployment,
  geminiKey: req.headers['x-gemini-key'] || req.body?.geminiKey,
  geminiModel: req.headers['x-gemini-model'] || req.body?.geminiModel
});

const postChatMessage = async (req, res, next) => {
  try {
    const {
      message,
      history = [],
      activeDocContext = null,
      activeVisionContext = null
    } = req.body || {};

    const customCreds = extractChatHeaders(req);

    const result = await generateChatReply({
      message,
      history,
      activeDocContext,
      activeVisionContext,
      customCreds
    });

    res.json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  postChatMessage
};
