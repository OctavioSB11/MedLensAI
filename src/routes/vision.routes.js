const express = require('express');
const upload = require('../middlewares/upload');
const { analyzeDocument, analyzeImage } = require('../controllers/vision.controller');

const router = express.Router();

router.post('/document-intelligence', upload.single('file'), analyzeDocument);
router.post('/image-analysis', upload.single('file'), analyzeImage);

module.exports = router;
