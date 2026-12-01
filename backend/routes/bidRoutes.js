const express = require('express');
const router = express.Router();
const {
  placeBid,
  getMyBids,
  getAuctionBids,
} = require('../controllers/bidController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

// Public route to view bids for a specific auction
router.get('/auction/:auctionId', getAuctionBids);

// Protected routes
router.use(protect);

router.post('/', placeBid);
router.get('/my-bids', getMyBids);

module.exports = router;
