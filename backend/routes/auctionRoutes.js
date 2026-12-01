const express = require('express');
const router = express.Router();
const {
  createAuction,
  getSellerAuctions,
  getPublicAuctions,
  getAuctionById,
  updateAuction,
  publishAuction,
  cancelAuction,
  deleteAuction,
  markOfflineSold,
  endLiveAuction,
  getArchivedAuctions,
} = require('../controllers/auctionController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

// Public route to browse active/scheduled/ended auctions
router.get('/', getPublicAuctions);

// Admin audit route
router.get('/admin/archived', protect, authorizeRoles('ADMIN'), getArchivedAuctions);

// Protected routes for auction creation & owner management (BUYER and SELLER)
router.post('/', protect, authorizeRoles('BUYER', 'SELLER'), createAuction);
router.get('/my-auctions', protect, authorizeRoles('BUYER', 'SELLER'), getSellerAuctions);
router.put('/:id', protect, authorizeRoles('BUYER', 'SELLER'), updateAuction);
router.delete('/:id', protect, authorizeRoles('BUYER', 'SELLER'), deleteAuction);
router.patch('/:id/publish', protect, authorizeRoles('BUYER', 'SELLER'), publishAuction);
router.patch('/:id/cancel', protect, authorizeRoles('BUYER', 'SELLER'), cancelAuction);
router.patch('/:id/offline-sold', protect, authorizeRoles('BUYER', 'SELLER'), markOfflineSold);
router.patch('/:id/end', protect, authorizeRoles('BUYER', 'SELLER'), endLiveAuction);

// Single auction view (Public / Auth)
router.get('/:id', optionalAuth, getAuctionById);

module.exports = router;


