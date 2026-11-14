const express = require('express');
const upload = require('../middlewares/upload');
const { transcribeAudio, synthesizeSpeech } = require('../controllers/speech.controller');

const router = express.Router();

router.post('/fast-transcription', upload.single('audio'), transcribeAudio);
router.post('/text-to-speech', synthesizeSpeech);

module.exports = router;
