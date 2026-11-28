const express = require('express');

const visionRoutes = require('./vision.routes');
const speechRoutes = require('./speech.routes');
const chatRoutes = require('./chat.routes');
const { getHealthStatus } = require('../controllers/health.controller');

const router = express.Router();

router.get('/health', getHealthStatus);
router.use('/vision', visionRoutes);
router.use('/speech', speechRoutes);
router.use('/chat', chatRoutes);

module.exports = router;
