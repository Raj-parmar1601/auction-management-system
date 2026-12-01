const mongoose = require('mongoose');
const Dispute = require('../models/Dispute');
const DisputeResponse = require('../models/DisputeResponse');
const Product = require('../models/Product');
const User = require('../models/User');
const { createNotification, notifyAdmins } = require('../services/notificationService');
const { NOTIFICATION_TYPES, REFERENCE_TYPES } = require('../utils/notificationTypes');
const { createAuditLog } = require('../services/auditService');

const generateDisputeId = () => {
  const year = new Date().getFullYear();
  const randomSuffix = Math.floor(100000 + Math.random() * 900000);
  return `DSP-${year}-${randomSuffix}`;
};

/**
 * @desc    Create a new dispute for a product
 * @route   POST /api/disputes
 * @access  Private (Authenticated User)
 */
const createDispute = async (req, res) => {
  try {
    const { productId, transactionId, reason, description, againstUserId } = req.body;

    let targetProductId = productId || req.body.product;
    let targetTransactionId = transactionId || req.body.transaction;
    let againstUser = againstUserId;
    const currentUserId = req.user._id.toString();

    // If productId or againstUser is omitted, try resolving from Transaction
    if (targetTransactionId && mongoose.Types.ObjectId.isValid(targetTransactionId)) {
      const Transaction = require('../models/Transaction');
      const transaction = await Transaction.findById(targetTransactionId);
      if (transaction) {
        if (!targetProductId) {
          targetProductId = transaction.product;
        }
        if (!againstUser) {
          if (transaction.buyer.toString() === currentUserId) {
            againstUser = transaction.seller;
          } else if (transaction.seller.toString() === currentUserId) {
            againstUser = transaction.buyer;
          }
        }
      }
    }

    if (!targetProductId || !mongoose.Types.ObjectId.isValid(targetProductId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid Product ID is required to raise a dispute',
      });
    }

    if (!reason || !Dispute.allowedDisputeReasons.includes(reason)) {
      return res.status(400).json({
        success: false,
        message: `Invalid dispute reason. Allowed reasons: ${Dispute.allowedDisputeReasons.join(', ')}`,
      });
    }

    if (!description || description.trim().length < 20) {
      return res.status(400).json({
        success: false,
        message: 'Description must be at least 20 characters',
      });
    }

    const product = await Product.findById(targetProductId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product record not found',
      });
    }

    const raisedBy = req.user._id;

    if (!againstUser) {
      if (product.seller.toString() !== currentUserId) {
        againstUser = product.seller;
      } else {
        return res.status(400).json({
          success: false,
          message: 'Target user ID is required when seller raises a dispute',
        });
      }
    }

    const existingActiveDispute = await Dispute.findOne({
      product: product._id,
      raisedBy: raisedBy,
      status: { $in: ['OPEN', 'UNDER_REVIEW', 'WAITING_FOR_RESPONSE'] },
    });

    if (existingActiveDispute) {
      return res.status(400).json({
        success: false,
        message: 'An active dispute is already open for this product',
        dispute: existingActiveDispute,
      });
    }

    const dispute = await Dispute.create({
      disputeId: generateDisputeId(),
      transaction: targetTransactionId && mongoose.Types.ObjectId.isValid(targetTransactionId) ? targetTransactionId : null,
      product: product._id,
      raisedBy,
      againstUser,
      reason,
      description: description.trim(),
      status: 'OPEN',
      priority: 'MEDIUM',
    });

    await createNotification({
      recipient: againstUser,
      type: NOTIFICATION_TYPES.DISPUTE_RAISED,
      title: 'Dispute Raised',
      message: `A dispute (${dispute.disputeId}) was raised regarding product: ${product.title}.`,
      referenceType: REFERENCE_TYPES.DISPUTE,
      referenceId: dispute._id,
    });

    await notifyAdmins({
      type: NOTIFICATION_TYPES.DISPUTE_RAISED,
      title: 'New Dispute Raised',
      message: `Dispute ${dispute.disputeId} was raised on product: ${product.title}.`,
      referenceType: REFERENCE_TYPES.DISPUTE,
      referenceId: dispute._id,
    });

    await createAuditLog({
      action: 'DISPUTE_RAISED',
      entityType: 'Dispute',
      entityId: dispute._id,
      description: `Dispute ${dispute.disputeId} raised for product ${product.title}. Reason: ${dispute.reason}`,
      metadata: { disputeId: dispute.disputeId, reason: dispute.reason, productId: product._id },
      req,
    });

    const populated = await Dispute.findById(dispute._id)
      .populate('product', 'title category condition location images price')
      .populate('raisedBy', 'name email role trustScore averageRating')
      .populate('againstUser', 'name email role trustScore averageRating');

    return res.status(201).json({
      success: true,
      message: 'Dispute submitted successfully and logged for admin review',
      dispute: populated,
    });
  } catch (error) {
    console.error('Create dispute error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error creating dispute',
    });
  }
};

/**
 * @desc    Get current user's disputes
 * @route   GET /api/disputes/my-disputes
 * @access  Private (Authenticated User)
 */
const getMyDisputes = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const filter = {
      $or: [{ raisedBy: req.user._id }, { againstUser: req.user._id }],
    };

    if (req.query.status) {
      filter.status = req.query.status.toUpperCase();
    }

    const total = await Dispute.countDocuments(filter);
    const disputes = await Dispute.find(filter)
      .populate('product', 'title category condition images price')
      .populate('raisedBy', 'name email role trustScore')
      .populate('againstUser', 'name email role trustScore')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    return res.status(200).json({
      success: true,
      disputes,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    console.error('Get my disputes error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving your disputes',
    });
  }
};

/**
 * @desc    Get dispute details by ID
 * @route   GET /api/disputes/:id
 * @access  Private (Participant or Admin)
 */
const getDisputeById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: 'Dispute record not found',
      });
    }

    const dispute = await Dispute.findById(req.params.id)
      .populate('product', 'title description category subCategory images condition brand model year location price')
      .populate('raisedBy', 'name email phone role trustScore averageRating disputeCount isVerified')
      .populate('againstUser', 'name email phone role trustScore averageRating disputeCount isVerified')
      .populate('resolution.resolvedBy', 'name email role');

    if (!dispute) {
      return res.status(404).json({
        success: false,
        message: 'Dispute record not found',
      });
    }

    const currentUserId = req.user._id.toString();
    const isRaisedBy = dispute.raisedBy?._id?.toString() === currentUserId;
    const isAgainstUser = dispute.againstUser?._id?.toString() === currentUserId;
    const isAdmin = req.user.role === 'ADMIN';

    if (!isRaisedBy && !isAgainstUser && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view this dispute',
      });
    }

    const responses = await DisputeResponse.find({ dispute: dispute._id })
      .populate('respondedBy', 'name email role trustScore')
      .sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      dispute,
      responses,
    });
  } catch (error) {
    console.error('Get dispute details error:', error);
    if (error.kind === 'ObjectId' || error.name === 'CastError') {
      return res.status(404).json({ success: false, message: 'Dispute not found' });
    }
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving dispute details',
    });
  }
};

/**
 * @desc    Submit a response to a dispute
 * @route   POST /api/disputes/:id/respond
 * @access  Private (Participant only)
 */
const respondToDispute = async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || message.trim().length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Response message must be at least 10 characters',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: 'Dispute record not found',
      });
    }

    const dispute = await Dispute.findById(req.params.id);
    if (!dispute) {
      return res.status(404).json({
        success: false,
        message: 'Dispute record not found',
      });
    }

    const currentUserId = req.user._id.toString();
    const isRaisedBy = dispute.raisedBy.toString() === currentUserId;
    const isAgainstUser = dispute.againstUser.toString() === currentUserId;
    const isAdmin = req.user.role === 'ADMIN';

    if (!isRaisedBy && !isAgainstUser && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to respond to this dispute',
      });
    }

    const response = await DisputeResponse.create({
      dispute: dispute._id,
      respondedBy: req.user._id,
      message: message.trim(),
    });

    const recipientId = isRaisedBy ? dispute.againstUser : dispute.raisedBy;
    await createNotification({
      recipient: recipientId,
      type: NOTIFICATION_TYPES.DISPUTE_RESPONSE,
      title: 'Dispute Response Received',
      message: `A new response was submitted for dispute ${dispute.disputeId}.`,
      referenceType: REFERENCE_TYPES.DISPUTE,
      referenceId: dispute._id,
    });

    const populatedResponse = await DisputeResponse.findById(response._id).populate(
      'respondedBy',
      'name email role trustScore'
    );

    return res.status(201).json({
      success: true,
      message: 'Response submitted successfully',
      response: populatedResponse,
    });
  } catch (error) {
    console.error('Respond to dispute error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error submitting dispute response',
    });
  }
};

/**
 * @desc    Cancel an open dispute (Initiator only)
 * @route   PATCH /api/disputes/:id/cancel
 * @access  Private (Initiator only)
 */
const cancelDispute = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Dispute record not found' });
    }

    const dispute = await Dispute.findById(req.params.id);
    if (!dispute) {
      return res.status(404).json({ success: false, message: 'Dispute record not found' });
    }

    if (dispute.raisedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the initiator can cancel this dispute' });
    }

    if (['RESOLVED_BUYER', 'RESOLVED_SELLER', 'CANCELLED'].includes(dispute.status)) {
      return res.status(400).json({ success: false, message: `Dispute is already ${dispute.status.toLowerCase()}` });
    }

    dispute.status = 'CANCELLED';
    await dispute.save();

    await createAuditLog({
      action: 'DISPUTE_CANCELLED',
      entityType: 'Dispute',
      entityId: dispute._id,
      description: `Dispute ${dispute.disputeId} cancelled by initiator`,
      req,
    });

    return res.status(200).json({
      success: true,
      message: 'Dispute cancelled successfully',
      dispute,
    });
  } catch (error) {
    console.error('Cancel dispute error:', error);
    return res.status(500).json({ success: false, message: 'Server error cancelling dispute' });
  }
};

module.exports = {
  createDispute,
  getMyDisputes,
  getDisputeById,
  respondToDispute,
  cancelDispute,
};
