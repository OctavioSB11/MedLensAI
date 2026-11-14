const express = require('express');

const visionRoutes = require('./vision.routes');
const speechRoutes = require('./speech.routes');
const { getHealthStatus } = require('../controllers/health.controller');

const router = express.Router();

router.get('/health', getHealthStatus);
router.use('/vision', visionRoutes);
router.use('/speech', speechRoutes);

module.exports = router;
