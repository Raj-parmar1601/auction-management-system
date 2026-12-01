const express = require('express');
const router = express.Router();
const { getAllBids } = require('../controllers/adminBidController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.use(protect);
router.use(authorizeRoles('ADMIN'));

router.get('/', getAllBids);

module.exports = router;
