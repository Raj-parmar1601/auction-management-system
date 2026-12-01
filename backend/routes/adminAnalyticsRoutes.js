const express = require('express');
const router = express.Router();
const { getAnalyticsOverview } = require('../controllers/adminAnalyticsController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

// All analytics routes require ADMIN authorization
router.use(protect, authorizeRoles('ADMIN'));

// Analytics Overview
router.get('/overview', getAnalyticsOverview);

module.exports = router;
