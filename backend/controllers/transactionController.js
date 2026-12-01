const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const Auction = require('../models/Auction');
const Bid = require('../models/Bid');
const Product = require('../models/Product');
const User = require('../models/User');
const { createAuditLog } = require('../services/auditService');
const { createNotification } = require('../services/notificationService');
const { NOTIFICATION_TYPES, REFERENCE_TYPES } = require('../utils/notificationTypes');

const generateTransactionId = () => {
  const year = new Date().getFullYear();
  const randomSuffix = Math.floor(100000 + Math.random() * 900000);
  return `TXN-${year}-${randomSuffix}`;
};

/**
 * @desc    Get Buyer's own transactions
 * @route   GET /api/transactions/my-buyer-transactions
 * @access  Private (BUYER / Authenticated)
 */
const getMyBuyerTransactions = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const filter = { buyer: req.user._id };

    if (req.query.status) {
      filter.transactionStatus = req.query.status.toUpperCase();
    }

    const total = await Transaction.countDocuments(filter);
    const transactions = await Transaction.find(filter)
      .populate('product', 'title category condition images price location')
      .populate('seller', 'name email phone trustScore averageRating isVerified')
      .populate('buyer', 'name email phone trustScore averageRating isVerified')
      .populate('auction', 'title startingPrice highestBidAmount status endDate')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    return res.status(200).json({
      success: true,
      transactions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    console.error('Get my buyer transactions error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving buyer transactions',
    });
  }
};

/**
 * @desc    Get Seller's own transactions
 * @route   GET /api/transactions/my-seller-transactions
 * @access  Private (SELLER / Authenticated)
 */
const getMySellerTransactions = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const filter = { seller: req.user._id };

    if (req.query.status) {
      filter.transactionStatus = req.query.status.toUpperCase();
    }

    const total = await Transaction.countDocuments(filter);
    const transactions = await Transaction.find(filter)
      .populate('product', 'title category condition images price location')
      .populate('seller', 'name email phone trustScore averageRating isVerified')
      .populate('buyer', 'name email phone trustScore averageRating isVerified')
      .populate('auction', 'title startingPrice highestBidAmount status endDate')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    return res.status(200).json({
      success: true,
      transactions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    console.error('Get my seller transactions error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving seller transactions',
    });
  }
};

/**
 * @desc    Get single transaction by ID
 * @route   GET /api/transactions/:id
 * @access  Private (Participant or Admin)
 */
const getTransactionById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: 'Transaction record not found',
      });
    }

    const transaction = await Transaction.findById(req.params.id)
      .populate('product', 'title description category subCategory condition images brand model year location price')
      .populate('seller', 'name email phone trustScore averageRating disputeCount isVerified')
      .populate('buyer', 'name email phone trustScore averageRating disputeCount isVerified')
      .populate('auction', 'title startingPrice highestBidAmount status endDate reservePrice')
      .populate('winningBid', 'amount createdAt');

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction record not found',
      });
    }

    const currentUserId = req.user._id.toString();
    const isBuyer = transaction.buyer?._id?.toString() === currentUserId;
    const isSeller = transaction.seller?._id?.toString() === currentUserId;
    const isAdmin = req.user.role === 'ADMIN';

    if (!isBuyer && !isSeller && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view this transaction',
      });
    }

    return res.status(200).json({
      success: true,
      transaction,
    });
  } catch (error) {
    console.error('Get transaction details error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving transaction details',
    });
  }
};

/**
 * @desc    Update transaction status
 * @route   PATCH /api/transactions/:id/status
 * @access  Private (Participant or Admin)
 */
const updateTransactionStatus = async (req, res) => {
  try {
    const { transactionStatus } = req.body;

    if (!transactionStatus || !Transaction.allowedTransactionStatuses.includes(transactionStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid transaction status. Allowed values: ${Transaction.allowedTransactionStatuses.join(', ')}`,
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: 'Transaction record not found',
      });
    }

    const transaction = await Transaction.findById(req.params.id);
    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction record not found',
      });
    }

    const currentUserId = req.user._id.toString();
    const isBuyer = transaction.buyer.toString() === currentUserId;
    const isSeller = transaction.seller.toString() === currentUserId;
    const isAdmin = req.user.role === 'ADMIN';

    if (!isBuyer && !isSeller && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this transaction',
      });
    }

    transaction.transactionStatus = transactionStatus;
    await transaction.save();

    await createAuditLog({
      action: 'TRANSACTION_STATUS_UPDATED',
      entityType: 'Transaction',
      entityId: transaction._id,
      description: `Transaction ${transaction.transactionId} status updated to ${transactionStatus}`,
      metadata: { transactionId: transaction.transactionId, transactionStatus },
      req,
    });

    const populated = await Transaction.findById(transaction._id)
      .populate('product')
      .populate('seller', 'name email trustScore')
      .populate('buyer', 'name email trustScore')
      .populate('auction');

    return res.status(200).json({
      success: true,
      message: 'Transaction status updated successfully',
      transaction: populated,
    });
  } catch (error) {
    console.error('Update transaction status error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error updating transaction status',
    });
  }
};

/**
 * @desc    Get all platform transactions for Admin
 * @route   GET /api/admin/transactions
 * @access  Private (ADMIN only)
 */
const getAdminTransactions = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const filter = {};

    if (req.query.transactionStatus) {
      filter.transactionStatus = req.query.transactionStatus.toUpperCase();
    }

    if (req.query.search && req.query.search.trim()) {
      const searchRegex = new RegExp(req.query.search.trim(), 'i');
      filter.$or = [{ transactionId: searchRegex }];
    }

    const total = await Transaction.countDocuments(filter);
    const transactions = await Transaction.find(filter)
      .populate('product', 'title category condition images price')
      .populate('seller', 'name email role trustScore')
      .populate('buyer', 'name email role trustScore')
      .populate('auction', 'title highestBidAmount status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    return res.status(200).json({
      success: true,
      transactions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    console.error('Admin get all transactions error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving platform transactions',
    });
  }
};

/**
 * @desc    Get transaction audit details for Admin
 * @route   GET /api/admin/transactions/:id
 * @access  Private (ADMIN only)
 */
const getAdminTransactionById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: 'Transaction audit record not found',
      });
    }

    const transaction = await Transaction.findById(req.params.id)
      .populate('product')
      .populate('seller', 'name email phone role trustScore averageRating disputeCount isVerified')
      .populate('buyer', 'name email phone role trustScore averageRating disputeCount isVerified')
      .populate('auction')
      .populate('winningBid');

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction audit record not found',
      });
    }

    return res.status(200).json({
      success: true,
      transaction,
    });
  } catch (error) {
    console.error('Admin get transaction details error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving transaction audit details',
    });
  }
};

/**
 * @desc    Admin manually triggers transaction creation from ended auction with winner
 * @route   POST /api/admin/transactions/from-auction/:auctionId
 * @access  Private (ADMIN only)
 */
const adminCreateTransaction = async (req, res) => {
  try {
    const { auctionId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(auctionId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid Auction ID is required',
      });
    }

    const auction = await Auction.findById(auctionId);
    if (!auction) {
      return res.status(404).json({
        success: false,
        message: 'Auction not found',
      });
    }

    // Check existing transaction guard
    let existingTxn = await Transaction.findOne({ auction: auction._id });
    if (existingTxn) {
      const populated = await Transaction.findById(existingTxn._id)
        .populate('product')
        .populate('seller', 'name email trustScore')
        .populate('buyer', 'name email trustScore')
        .populate('auction');

      return res.status(200).json({
        success: true,
        message: 'Transaction already exists for this auction',
        transaction: populated,
      });
    }

    const highestBid = await Bid.findOne({ auction: auction._id }).sort({ amount: -1 });
    if (!highestBid) {
      return res.status(400).json({
        success: false,
        message: 'Cannot create transaction for auction without valid bids',
      });
    }

    const transaction = await Transaction.create({
      transactionId: generateTransactionId(),
      auction: auction._id,
      product: auction.product,
      seller: auction.seller,
      buyer: highestBid.bidder,
      winningBid: highestBid._id,
      amount: highestBid.amount,
      transactionStatus: 'COMPLETED',
    });

    await createAuditLog({
      action: 'TRANSACTION_CREATED',
      entityType: 'Transaction',
      entityId: transaction._id,
      description: `Transaction ${transaction.transactionId} created for auction "${auction.title}"`,
      metadata: { auctionId: auction._id, amount: highestBid.amount, buyerId: highestBid.bidder },
      req,
    });

    const populated = await Transaction.findById(transaction._id)
      .populate('product')
      .populate('seller', 'name email trustScore')
      .populate('buyer', 'name email trustScore')
      .populate('auction');

    return res.status(201).json({
      success: true,
      message: 'Transaction created successfully',
      transaction: populated,
    });
  } catch (error) {
    console.error('Admin create transaction error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error creating transaction',
    });
  }
};

module.exports = {
  getMyBuyerTransactions,
  getMySellerTransactions,
  getTransactionById,
  updateTransactionStatus,
  getAdminTransactions,
  getAdminTransactionById,
  adminCreateTransaction,
};
