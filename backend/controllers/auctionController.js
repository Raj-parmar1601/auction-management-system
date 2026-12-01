const mongoose = require('mongoose');
const Auction = require('../models/Auction');
const Product = require('../models/Product');
const Bid = require('../models/Bid');
const Transaction = require('../models/Transaction');
const { syncAuctionStatus, syncMultipleAuctions } = require('../utils/auctionStatus');
const { createAuditLog } = require('../services/auditService');

/**
 * @desc    Create a new auction listing (Seller only)
 * @route   POST /api/auctions
 * @access  Private (SELLER)
 */
const createAuction = async (req, res) => {
  try {
    const {
      title,
      description,
      productId,
      startingPrice,
      reservePrice,
      minBidIncrement,
      startDate,
      endDate,
    } = req.body;

    if (!title || !productId || startingPrice === undefined || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Title, product, starting price, start date, and end date are required',
      });
    }

    // Verify Product exists and belongs to seller
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Associated product not found',
      });
    }

    if (product.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only create an auction for your own product',
      });
    }

    if (product.status !== 'APPROVED') {
      return res.status(400).json({
        success: false,
        message: 'Auctions can only be created for APPROVED products',
      });
    }

    const ALLOWED_AUCTION_CATEGORIES = [
      'Electronics',
      'Vehicles',
      'Furniture',
      'Fashion',
      'Collectibles',
      'Books',
      'Sports',
      'Home & Garden',
      'Other',
    ];

    if (!ALLOWED_AUCTION_CATEGORIES.includes(product.category)) {
      return res.status(400).json({
        success: false,
        message: `Auctions cannot be created for product category '${product.category}'. Permitted auction categories: ${ALLOWED_AUCTION_CATEGORIES.join(', ')}`,
      });
    }

    // Check if an active auction already exists for this product
    const existingActiveAuction = await Auction.findOne({
      product: product._id,
      status: { $in: ['DRAFT', 'SCHEDULED', 'LIVE'] },
    });

    if (existingActiveAuction) {
      return res.status(400).json({
        success: false,
        message: 'An active auction already exists for this product',
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    const now = new Date();

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid start or end date format',
      });
    }

    if (end <= start) {
      return res.status(400).json({
        success: false,
        message: 'End date must be after start date',
      });
    }

    const numStartingPrice = Number(startingPrice);
    if (numStartingPrice < 0) {
      return res.status(400).json({
        success: false,
        message: 'Starting price cannot be negative',
      });
    }

    // Initial status determination
    let initialStatus = 'DRAFT';
    if (now >= start && now < end) {
      initialStatus = 'LIVE';
    } else if (now < start) {
      initialStatus = 'SCHEDULED';
    }

    const auction = await Auction.create({
      title: title.trim(),
      description: description ? description.trim() : product.description,
      product: product._id,
      seller: req.user._id,
      startingPrice: numStartingPrice,
      reservePrice: reservePrice ? Number(reservePrice) : 0,
      minBidIncrement: minBidIncrement ? Number(minBidIncrement) : 100,
      highestBidAmount: numStartingPrice,
      startDate: start,
      endDate: end,
      status: initialStatus,
      isPublished: true,
    });

    await createAuditLog({
      action: 'AUCTION_CREATED',
      entityType: 'Auction',
      entityId: auction._id,
      description: `Auction "${auction.title}" created by seller`,
      metadata: { auctionId: auction._id, title: auction.title },
      req,
    });

    const populated = await Auction.findById(auction._id)
      .populate('product', 'title category condition images price')
      .populate('seller', 'name trustScore isVerified averageRating');

    return res.status(201).json({
      success: true,
      message: 'Auction created successfully',
      auction: populated,
    });
  } catch (error) {
    console.error('Create auction error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error creating auction',
    });
  }
};

/**
 * @desc    Get Seller's own auctions
 * @route   GET /api/auctions/my-auctions
 * @access  Private (SELLER)
 */
const getSellerAuctions = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 50;
    const skip = (page - 1) * limit;

    const filter = { seller: req.user._id };

    if (req.query.status) {
      const st = req.query.status.toUpperCase();
      if (st === 'OFFLINE_SOLD') {
        filter.offlineSold = true;
      } else if (st === 'ARCHIVED' || st === 'DELETED') {
        filter.isDeleted = true;
      } else if (st !== 'ALL') {
        filter.status = st;
        filter.isDeleted = { $ne: true };
        filter.offlineSold = { $ne: true };
      }
    }

    let auctions = await Auction.find(filter)
      .populate('product', 'title category condition images price')
      .populate('winner', 'name email')
      .populate('highestBidder', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Sync real-time statuses
    auctions = await syncMultipleAuctions(auctions);

    const total = await Auction.countDocuments(filter);

    return res.status(200).json({
      success: true,
      auctions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    console.error('Get seller auctions error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving seller auctions',
    });
  }
};

/**
 * @desc    Get Public Auctions (LIVE, SCHEDULED, ENDED) with search, filter, sort
 * @route   GET /api/auctions
 * @access  Public
 */
const getPublicAuctions = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 12;
    const skip = (page - 1) * limit;

    const filter = {
      isPublished: true,
      isDeleted: { $ne: true },
      offlineSold: { $ne: true },
    };

    if (req.query.status) {
      filter.status = req.query.status.toUpperCase();
    } else {
      filter.status = { $in: ['LIVE', 'SCHEDULED', 'ENDED'] };
    }

    if (req.query.search && req.query.search.trim()) {
      const safeSearch = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const searchRegex = new RegExp(safeSearch, 'i');

      const matchingProducts = await Product.find({
        $or: [
          { title: searchRegex },
          { description: searchRegex },
          { brand: searchRegex },
          { model: searchRegex },
          { category: searchRegex },
          { subCategory: searchRegex },
        ],
      }).select('_id').lean();

      const pIds = matchingProducts.map((p) => p._id);

      filter.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { product: { $in: pIds } },
      ];
    }

    if (req.query.category && req.query.category.trim() && req.query.category.trim() !== 'All Categories') {
      const prodQuery = { category: req.query.category.trim() };
      if (req.query.subCategory && req.query.subCategory.trim()) {
        prodQuery.subCategory = req.query.subCategory.trim();
      }
      const matchingProducts = await Product.find(prodQuery).select('_id').lean();
      const pIds = matchingProducts.map((p) => p._id);
      filter.product = { $in: pIds };
    } else if (req.query.subCategory && req.query.subCategory.trim()) {
      const matchingProducts = await Product.find({ subCategory: req.query.subCategory.trim() }).select('_id').lean();
      const pIds = matchingProducts.map((p) => p._id);
      filter.product = { $in: pIds };
    }

    // Sort order
    let sort = { createdAt: -1 };
    if (req.query.sortBy === 'endingSoon') {
      sort = { endDate: 1 };
    } else if (req.query.sortBy === 'highestBid') {
      sort = { highestBidAmount: -1 };
    } else if (req.query.sortBy === 'mostBids') {
      sort = { bidCount: -1 };
    }

    let auctions = await Auction.find(filter)
      .populate('product', 'title category condition images price location')
      .populate('seller', 'name trustScore isVerified averageRating')
      .populate('highestBidder', 'name')
      .sort(sort)
      .skip(skip)
      .limit(limit);

    // Sync time-based status
    auctions = await syncMultipleAuctions(auctions);

    const total = await Auction.countDocuments(filter);

    return res.status(200).json({
      success: true,
      auctions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    console.error('Get public auctions error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving public auctions',
    });
  }
};

/**
 * @desc    Get single Auction details by ID
 * @route   GET /api/auctions/:id
 * @access  Public / Authenticated
 */
const getAuctionById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Auction not found' });
    }

    let auction = await Auction.findById(req.params.id)
      .populate('product')
      .populate('seller', 'name email phone trustScore isVerified averageRating totalDeals disputeCount')
      .populate('highestBidder', 'name trustScore isVerified');

    if (!auction) {
      return res.status(404).json({ success: false, message: 'Auction not found' });
    }

    // Sync time-based status
    auction = await syncAuctionStatus(auction);

    // Increment view count
    auction.viewsCount = (auction.viewsCount || 0) + 1;
    await auction.save();

    // Fetch recent bids for this auction
    const bids = await Bid.find({ auction: auction._id })
      .populate('bidder', 'name trustScore isVerified')
      .sort({ createdAt: -1 })
      .limit(20);

    return res.status(200).json({
      success: true,
      auction,
      bids,
    });
  } catch (error) {
    console.error('Get auction by id error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving auction details',
    });
  }
};

/**
 * @desc    Update auction details (Seller only)
 * @route   PUT /api/auctions/:id
 * @access  Private (SELLER owner)
 */
const updateAuction = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Auction not found' });
    }

    const auction = await Auction.findById(req.params.id);
    if (!auction) {
      return res.status(404).json({ success: false, message: 'Auction not found' });
    }

    if (auction.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this auction' });
    }

    if (auction.status === 'ENDED' || auction.status === 'CANCELLED') {
      return res.status(400).json({
        success: false,
        message: `Cannot edit an auction with status ${auction.status}`,
      });
    }

    const { title, description, startingPrice, reservePrice, minBidIncrement, startDate, endDate } = req.body;

    if (title) auction.title = title.trim();
    if (description !== undefined) auction.description = description.trim();
    if (startingPrice !== undefined && auction.bidCount === 0) {
      auction.startingPrice = Number(startingPrice);
      auction.highestBidAmount = Number(startingPrice);
    }
    if (reservePrice !== undefined) auction.reservePrice = Number(reservePrice);
    if (minBidIncrement !== undefined) auction.minBidIncrement = Number(minBidIncrement);
    if (startDate) auction.startDate = new Date(startDate);
    if (endDate) auction.endDate = new Date(endDate);

    await syncAuctionStatus(auction);
    await auction.save();

    return res.status(200).json({
      success: true,
      message: 'Auction updated successfully',
      auction,
    });
  } catch (error) {
    console.error('Update auction error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error updating auction',
    });
  }
};

/**
 * @desc    Publish auction
 * @route   PATCH /api/auctions/:id/publish
 * @access  Private (SELLER owner)
 */
const publishAuction = async (req, res) => {
  try {
    const auction = await Auction.findById(req.params.id);
    if (!auction) return res.status(404).json({ success: false, message: 'Auction not found' });

    if (auction.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    auction.isPublished = true;
    await syncAuctionStatus(auction);
    await auction.save();

    return res.status(200).json({
      success: true,
      message: 'Auction published successfully',
      auction,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error publishing auction' });
  }
};

/**
 * @desc    Cancel auction
 * @route   PATCH /api/auctions/:id/cancel
 * @access  Private (SELLER owner)
 */
const cancelAuction = async (req, res) => {
  try {
    const auction = await Auction.findById(req.params.id);
    if (!auction) return res.status(404).json({ success: false, message: 'Auction not found' });

    if (auction.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (auction.status === 'ENDED') {
      return res.status(400).json({ success: false, message: 'Cannot cancel an ended auction' });
    }

    auction.status = 'CANCELLED';
    await auction.save();

    return res.status(200).json({
      success: true,
      message: 'Auction cancelled successfully',
      auction,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error cancelling auction' });
  }
};

/**
 * @desc    Soft Delete / Archive Auction (Owner only, ENDED unsold only)
 * @route   DELETE /api/auctions/:id
 * @access  Private (SELLER owner)
 */
const deleteAuction = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Auction not found' });
    }

    let auction = await Auction.findById(req.params.id);
    if (!auction) return res.status(404).json({ success: false, message: 'Auction not found' });

    auction = await syncAuctionStatus(auction);

    // Ownership check
    if (auction.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to manage this auction' });
    }

    if (auction.isDeleted) {
      return res.status(400).json({ success: false, message: 'Auction is already archived' });
    }

    if (auction.offlineSold) {
      return res.status(400).json({ success: false, message: 'Auction is marked as offline sold and cannot be deleted' });
    }

    // Must be ENDED to delete/archive
    if (auction.status !== 'ENDED') {
      return res.status(400).json({
        success: false,
        message: 'Only ended unsold auctions can be archived or deleted. Live or active auctions cannot be deleted.',
      });
    }

    // Check if auction resulted in a successful sale/transaction
    const existingTxn = await Transaction.findOne({ auction: auction._id, transactionStatus: { $ne: 'CANCELLED' } });
    if (existingTxn || auction.winner || (auction.winningAmount > 0 && auction.winningAmount >= (auction.reservePrice || 0))) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete an auction that resulted in a successful sale or completed transaction.',
      });
    }

    // Perform soft delete
    auction.isDeleted = true;
    auction.deletedAt = new Date();
    auction.deletedBy = req.user._id;
    auction.deletionReason = 'OWNER_DELETED';
    await auction.save();

    await createAuditLog({
      action: 'AUCTION_ARCHIVED',
      entityType: 'Auction',
      entityId: auction._id,
      description: `Auction "${auction.title}" was soft-deleted/archived by owner`,
      metadata: { auctionId: auction._id, reason: 'OWNER_DELETED' },
      req,
    });

    return res.status(200).json({
      success: true,
      message: 'Auction archived successfully.',
      auction,
    });
  } catch (error) {
    console.error('Delete auction error:', error);
    return res.status(500).json({ success: false, message: 'Server error archiving auction' });
  }
};

/**
 * @desc    Mark Auction as Offline Sold (Owner only, ENDED unsold only)
 * @route   PATCH /api/auctions/:id/offline-sold
 * @access  Private (SELLER owner)
 */
const markOfflineSold = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Auction not found' });
    }

    let auction = await Auction.findById(req.params.id);
    if (!auction) return res.status(404).json({ success: false, message: 'Auction not found' });

    auction = await syncAuctionStatus(auction);

    // Ownership check
    if (auction.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to manage this auction' });
    }

    if (auction.isDeleted) {
      return res.status(400).json({ success: false, message: 'Cannot mark an archived auction as offline sold' });
    }

    if (auction.offlineSold) {
      return res.status(400).json({ success: false, message: 'Auction is already marked as offline sold' });
    }

    // Must be ENDED
    if (auction.status !== 'ENDED') {
      return res.status(400).json({
        success: false,
        message: 'Only ended auctions can be marked as offline sold.',
      });
    }

    // Check online transaction
    const existingTxn = await Transaction.findOne({ auction: auction._id, transactionStatus: { $ne: 'CANCELLED' } });
    if (existingTxn || auction.winner) {
      return res.status(400).json({
        success: false,
        message: 'Cannot mark as offline sold because an online winning transaction already exists for this auction.',
      });
    }

    auction.offlineSold = true;
    auction.offlineSoldAt = new Date();
    auction.deletionReason = 'OFFLINE_SOLD';
    await auction.save();

    await createAuditLog({
      action: 'AUCTION_OFFLINE_SOLD',
      entityType: 'Auction',
      entityId: auction._id,
      description: `Auction "${auction.title}" marked as offline sold by owner`,
      metadata: { auctionId: auction._id, reason: 'OFFLINE_SOLD' },
      req,
    });

    return res.status(200).json({
      success: true,
      message: 'Auction marked as offline sold successfully.',
      auction,
    });
  } catch (error) {
    console.error('Mark offline sold error:', error);
    return res.status(500).json({ success: false, message: 'Server error marking auction as offline sold' });
  }
};

/**
 * @desc    Manually End a LIVE or SCHEDULED Auction (Owner BUYER or SELLER)
 * @route   PATCH /api/auctions/:id/end
 * @access  Private (Auction Owner only)
 */
const endLiveAuction = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Auction not found' });
    }

    let auction = await Auction.findById(req.params.id);
    if (!auction) return res.status(404).json({ success: false, message: 'Auction not found' });

    auction = await syncAuctionStatus(auction);

    // Ownership check: Only auction owner (seller) can manually end
    if (auction.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You are not authorized to end another user\'s auction.' });
    }

    if (auction.status === 'ENDED' || auction.status === 'CANCELLED') {
      return res.status(400).json({
        success: false,
        message: `Auction is already ${auction.status} and cannot be manually ended.`,
      });
    }

    if (auction.status !== 'LIVE') {
      return res.status(400).json({
        success: false,
        message: 'Auction must currently be LIVE to be manually ended.',
      });
    }

    const { closureReason, closureReasonDetails } = req.body;
    if (!closureReason || !closureReason.trim()) {
      return res.status(400).json({
        success: false,
        message: 'A valid closure reason is required to end the auction.',
      });
    }

    const validReasons = ['Sold Offline', 'Product No Longer Available', 'Seller Requested Closure', 'Other'];
    const trimmedReason = closureReason.trim();
    if (!validReasons.includes(trimmedReason)) {
      return res.status(400).json({
        success: false,
        message: `Closure reason must be one of: ${validReasons.join(', ')}`,
      });
    }

    const finalDetails = (closureReasonDetails || '').trim();
    if (trimmedReason === 'Other' && !finalDetails) {
      return res.status(400).json({
        success: false,
        message: 'Please enter closure reason details when selecting "Other".',
      });
    }

    const prevStatus = auction.status;

    auction.previousStatus = prevStatus;
    auction.status = 'ENDED';
    auction.manualEnded = true;
    auction.endedAt = new Date();
    auction.endedBy = req.user._id;
    auction.closureReason = trimmedReason;
    auction.closureReasonDetails = finalDetails;

    if (trimmedReason === 'Sold Offline') {
      auction.offlineSold = true;
      auction.offlineSoldAt = new Date();
      if (!auction.deletionReason) {
        auction.deletionReason = 'OFFLINE_SOLD';
      }
    } else {
      // Preserve existing bids and evaluate winner if valid bids exist according to reserve price
      if (auction.bidCount > 0 && auction.highestBidder) {
        if (auction.reservePrice === 0 || auction.highestBidAmount >= auction.reservePrice) {
          auction.winner = auction.highestBidder;
          auction.winningAmount = auction.highestBidAmount;
        }
      }
    }

    await auction.save();

    await createAuditLog({
      action: 'AUCTION_MANUALLY_ENDED',
      entityType: 'Auction',
      entityId: auction._id,
      description: `Auction "${auction.title}" was manually ended by owner. Reason: ${trimmedReason}${finalDetails ? ` (${finalDetails})` : ''}`,
      metadata: {
        auctionId: auction._id,
        previousStatus: prevStatus,
        closureReason: trimmedReason,
        closureReasonDetails: finalDetails,
        offlineSold: auction.offlineSold,
      },
      req,
    });

    const populatedAuction = await Auction.findById(auction._id)
      .populate('product', 'title category condition images price')
      .populate('seller', 'name email phone trustScore isVerified role')
      .populate('highestBidder', 'name email')
      .populate('winner', 'name email')
      .populate('endedBy', 'name email role');

    return res.status(200).json({
      success: true,
      message: 'Auction ended successfully.',
      auction: populatedAuction,
    });
  } catch (error) {
    console.error('End live auction error:', error);
    return res.status(500).json({ success: false, message: 'Server error ending live auction' });
  }
};

/**
 * @desc    Get Admin Archived, Offline Sold & Manually Ended Auctions Log
 * @route   GET /api/auctions/admin/archived
 * @access  Private (ADMIN)
 */
const getArchivedAuctions = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 15;
    const skip = (page - 1) * limit;

    const filter = {
      $or: [{ isDeleted: true }, { offlineSold: true }, { manualEnded: true }],
    };

    const total = await Auction.countDocuments(filter);
    const auctions = await Auction.find(filter)
      .populate('product', 'title category condition images price')
      .populate('seller', 'name email phone trustScore isVerified role')
      .populate('highestBidder', 'name email')
      .populate('winner', 'name email')
      .populate('deletedBy', 'name email role')
      .populate('endedBy', 'name email role')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit);

    return res.status(200).json({
      success: true,
      auctions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    console.error('Get archived auctions error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving archived auctions' });
  }
};

module.exports = {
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
};

