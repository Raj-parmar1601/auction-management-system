const mongoose = require('mongoose');
const Bid = require('../models/Bid');
const Auction = require('../models/Auction');
const { syncAuctionStatus } = require('../utils/auctionStatus');
const { createNotification } = require('../services/notificationService');
const { NOTIFICATION_TYPES, REFERENCE_TYPES } = require('../utils/notificationTypes');
const { createAuditLog } = require('../services/auditService');

/**
 * @desc    Place a bid on a live auction
 * @route   POST /api/bids
 * @access  Private (BUYER or non-owner SELLER)
 */
const placeBid = async (req, res) => {
  try {
    const { auctionId, amount } = req.body;

    if (!auctionId || !mongoose.Types.ObjectId.isValid(auctionId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid Auction ID is required',
      });
    }

    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Bid amount must be a positive number',
      });
    }

    // 1. Fetch Auction
    let auction = await Auction.findById(auctionId);
    if (!auction) {
      return res.status(404).json({
        success: false,
        message: 'Auction not found',
      });
    }

    // 2. Sync auction status
    auction = await syncAuctionStatus(auction);

    // 3. Prevent Seller from bidding on their own auction
    if (auction.seller.toString() === req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Sellers are not permitted to bid on their own auctions',
      });
    }

    // 4. Verify Auction is LIVE
    if (auction.status !== 'LIVE') {
      return res.status(400).json({
        success: false,
        message: `Bids can only be placed on LIVE auctions. Current auction status: ${auction.status}`,
      });
    }

    // 5. Calculate minimum required bid
    let minimumRequired = auction.startingPrice;
    if (auction.bidCount > 0) {
      minimumRequired = auction.highestBidAmount + auction.minBidIncrement;
    }

    if (numAmount < minimumRequired) {
      return res.status(400).json({
        success: false,
        message: `Bid amount must be at least ₹${minimumRequired.toLocaleString('en-IN')}`,
        minimumRequired,
      });
    }

    // 6. Handle previous highest bidder notification
    const previousHighestBidder = auction.highestBidder;
    const previousHighestAmount = auction.highestBidAmount;

    if (previousHighestBidder) {
      // Mark previous bids on this auction as OUTBID
      await Bid.updateMany(
        { auction: auction._id, status: 'WINNING' },
        { $set: { status: 'OUTBID' } }
      );

      // Notify previous bidder if it was a different user
      if (previousHighestBidder.toString() !== req.user._id.toString()) {
        await createNotification({
          recipient: previousHighestBidder,
          type: NOTIFICATION_TYPES.OUTBID,
          title: 'You Have Been Outbid!',
          message: `You were outbid on "${auction.title}". New highest bid is ₹${numAmount.toLocaleString('en-IN')}.`,
          referenceType: REFERENCE_TYPES.AUCTION,
          referenceId: auction._id,
        });
      }
    }

    // 7. Create new Bid record
    const bid = await Bid.create({
      auction: auction._id,
      bidder: req.user._id,
      amount: numAmount,
      status: 'WINNING',
    });

    // 8. Update Auction state
    auction.highestBidAmount = numAmount;
    auction.highestBidder = req.user._id;
    auction.bidCount = (auction.bidCount || 0) + 1;
    await auction.save();

    await createAuditLog({
      action: 'BID_PLACED',
      entityType: 'Bid',
      entityId: bid._id,
      description: `Bid of ₹${numAmount.toLocaleString('en-IN')} placed on auction "${auction.title}"`,
      metadata: { auctionId: auction._id, amount: numAmount, bidderId: req.user._id },
      req,
    });

    const populatedBid = await Bid.findById(bid._id)
      .populate('bidder', 'name trustScore isVerified')
      .populate('auction', 'title highestBidAmount bidCount endDate status');

    return res.status(201).json({
      success: true,
      message: 'Bid placed successfully!',
      bid: populatedBid,
      auction: {
        id: auction._id,
        highestBidAmount: auction.highestBidAmount,
        highestBidder: req.user._id,
        bidCount: auction.bidCount,
      },
    });
  } catch (error) {
    console.error('Place bid error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error placing bid',
    });
  }
};

/**
 * @desc    Get currently logged in user's bids
 * @route   GET /api/bids/my-bids
 * @access  Private (BUYER)
 */
const getMyBids = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const filter = { bidder: req.user._id };

    const total = await Bid.countDocuments(filter);
    const bids = await Bid.find(filter)
      .populate({
        path: 'auction',
        select: 'title startingPrice highestBidAmount highestBidder status endDate isPublished images product seller',
        populate: [
          { path: 'product', select: 'title category images' },
          { path: 'seller', select: 'name trustScore isVerified' },
        ],
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    return res.status(200).json({
      success: true,
      bids,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    console.error('Get my bids error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving your bids',
    });
  }
};

/**
 * @desc    Get bid history for a specific auction
 * @route   GET /api/bids/auction/:auctionId
 * @access  Public / Authenticated
 */
const getAuctionBids = async (req, res) => {
  try {
    const { auctionId } = req.params;

    if (!auctionId || !mongoose.Types.ObjectId.isValid(auctionId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid Auction ID is required',
      });
    }

    const bids = await Bid.find({ auction: auctionId })
      .populate('bidder', 'name trustScore isVerified')
      .sort({ amount: -1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: bids.length,
      bids,
    });
  } catch (error) {
    console.error('Get auction bids error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving auction bids',
    });
  }
};

module.exports = {
  placeBid,
  getMyBids,
  getAuctionBids,
};
