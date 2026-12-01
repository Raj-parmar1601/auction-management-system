const mongoose = require('mongoose');
const Dispute = require('../models/Dispute');
const DisputeResponse = require('../models/DisputeResponse');
const User = require('../models/User');
const { createNotification } = require('../services/notificationService');
const { NOTIFICATION_TYPES, REFERENCE_TYPES } = require('../utils/notificationTypes');
const { createAuditLog } = require('../services/auditService');

/**
 * @desc    Get all disputes on platform for Admin audit
 * @route   GET /api/admin/disputes
 * @access  Private (ADMIN only)
 */
const getAllDisputes = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const filter = {};

    if (req.query.status) {
      filter.status = req.query.status.toUpperCase();
    }

    if (req.query.priority) {
      filter.priority = req.query.priority.toUpperCase();
    }

    if (req.query.search && req.query.search.trim()) {
      const searchRegex = new RegExp(req.query.search.trim(), 'i');
      filter.$or = [{ disputeId: searchRegex }, { reason: searchRegex }];
    }

    const total = await Dispute.countDocuments(filter);
    const disputes = await Dispute.find(filter)
      .populate('product', 'title category condition images price')
      .populate('raisedBy', 'name email role trustScore disputeCount')
      .populate('againstUser', 'name email role trustScore disputeCount')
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
    console.error('Admin get all disputes error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving disputes for admin',
    });
  }
};

/**
 * @desc    Get dispute audit details for Admin
 * @route   GET /api/admin/disputes/:id
 * @access  Private (ADMIN only)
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
      .populate('transaction')
      .populate('product', 'title description category subCategory images condition brand model year location')
      .populate('auction', 'title startingPrice highestBidAmount endDate status reservePrice')
      .populate('raisedBy', 'name email phone role trustScore averageRating successfulDeals cancelledDeals disputeCount isVerified isBlocked')
      .populate('againstUser', 'name email phone role trustScore averageRating successfulDeals cancelledDeals disputeCount isVerified isBlocked')
      .populate('resolution.resolvedBy', 'name email role');

    if (!dispute) {
      return res.status(404).json({
        success: false,
        message: 'Dispute record not found',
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
    console.error('Admin get dispute details error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving dispute details for admin',
    });
  }
};

/**
 * @desc    Update dispute status or priority (Admin triage)
 * @route   PATCH /api/admin/disputes/:id/status
 * @access  Private (ADMIN only)
 */
const updateDisputeStatus = async (req, res) => {
  try {
    const { status, priority } = req.body;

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

    if (status) {
      if (!Dispute.allowedDisputeStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid dispute status. Allowed: ${Dispute.allowedDisputeStatuses.join(', ')}`,
        });
      }
      dispute.status = status;
    }

    if (priority) {
      if (!Dispute.allowedDisputePriorities.includes(priority)) {
        return res.status(400).json({
          success: false,
          message: `Invalid dispute priority. Allowed: ${Dispute.allowedDisputePriorities.join(', ')}`,
        });
      }
      dispute.priority = priority;
    }

    await dispute.save();

    return res.status(200).json({
      success: true,
      message: 'Dispute triage updated successfully',
      dispute,
    });
  } catch (error) {
    console.error('Admin update dispute status error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error updating dispute triage',
    });
  }
};

/**
 * @desc    Resolve dispute with formal decision, note, and safe trust impact
 * @route   PATCH /api/admin/disputes/:id/resolve
 * @access  Private (ADMIN only)
 */
const resolveDispute = async (req, res) => {
  try {
    const { decision, note } = req.body;

    if (!decision || !Dispute.allowedResolutionDecisions.includes(decision)) {
      return res.status(400).json({
        success: false,
        message: `Invalid resolution decision. Allowed values: ${Dispute.allowedResolutionDecisions.join(', ')}`,
      });
    }

    if (!note || note.trim().length < 20) {
      return res.status(400).json({
        success: false,
        message: 'Resolution note must be at least 20 characters',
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

    // Idempotent Trust & Dispute Count Adjustments
    if (!dispute.trustPenalized) {
      const buyerDoc = await User.findById(dispute.raisedBy);
      const sellerDoc = await User.findById(dispute.againstUser);

      if (decision === 'WARNING_BUYER') {
        if (buyerDoc) {
          await User.findByIdAndUpdate(buyerDoc._id, {
            $inc: { disputeCount: 1 },
            $set: { trustScore: Math.max(0, buyerDoc.trustScore - 5) },
          });
        }
        dispute.trustPenalized = true;
      } else if (decision === 'WARNING_SELLER') {
        if (sellerDoc) {
          await User.findByIdAndUpdate(sellerDoc._id, {
            $inc: { disputeCount: 1 },
            $set: { trustScore: Math.max(0, sellerDoc.trustScore - 5) },
          });
        }
        dispute.trustPenalized = true;
      } else if (decision === 'FAVOR_BUYER') {
        if (sellerDoc) {
          await User.findByIdAndUpdate(sellerDoc._id, {
            $inc: { disputeCount: 1 },
            $set: { trustScore: Math.max(0, sellerDoc.trustScore - 10) },
          });
        }
        dispute.trustPenalized = true;
      } else if (decision === 'FAVOR_SELLER') {
        if (buyerDoc) {
          await User.findByIdAndUpdate(buyerDoc._id, {
            $inc: { disputeCount: 1 },
            $set: { trustScore: Math.max(0, buyerDoc.trustScore - 10) },
          });
        }
        dispute.trustPenalized = true;
      } else if (decision === 'CANCEL_TRANSACTION') {
        if (transaction) {
          transaction.transactionStatus = 'CANCELLED';
          transaction.trustUpdated = true;
          await transaction.save();
        }
        if (sellerDoc) {
          await User.findByIdAndUpdate(sellerDoc._id, {
            $inc: { cancelledDeals: 1, disputeCount: 1 },
            $set: { trustScore: Math.max(0, sellerDoc.trustScore - 5) },
          });
        }
        dispute.trustPenalized = true;
      }
    }

    // Determine final status
    let finalStatus = 'RESOLVED_BUYER';
    if (decision === 'FAVOR_SELLER' || decision === 'WARNING_BUYER') {
      finalStatus = 'RESOLVED_SELLER';
    } else if (decision === 'NO_ACTION') {
      finalStatus = 'REJECTED';
    } else if (decision === 'FAVOR_BUYER' || decision === 'WARNING_SELLER' || decision === 'CANCEL_TRANSACTION') {
      finalStatus = 'RESOLVED_BUYER';
    }

    dispute.status = finalStatus;
    dispute.resolution = {
      decision,
      note: note.trim(),
      resolvedBy: req.user._id,
      resolvedAt: new Date(),
    };

    await dispute.save();

    await createAuditLog({
      action: 'ADMIN_RESOLVED_DISPUTE',
      entityType: 'Dispute',
      entityId: dispute._id,
      description: `Admin resolved dispute ${dispute.disputeId}. Decision: ${decision}`,
      metadata: { disputeId: dispute.disputeId, decision, note: dispute.resolution.note },
      req,
    });

    // Notify both parties about resolution
    await createNotification({
      recipient: dispute.raisedBy,
      type: NOTIFICATION_TYPES.DISPUTE_RESOLVED,
      title: 'Dispute Resolved',
      message: `Dispute ${dispute.disputeId} has been resolved by AuctionTrust. Decision: ${decision}.`,
      referenceType: REFERENCE_TYPES.DISPUTE,
      referenceId: dispute._id,
    });

    await createNotification({
      recipient: dispute.againstUser,
      type: NOTIFICATION_TYPES.DISPUTE_RESOLVED,
      title: 'Dispute Resolved',
      message: `Dispute ${dispute.disputeId} has been resolved by AuctionTrust. Decision: ${decision}.`,
      referenceType: REFERENCE_TYPES.DISPUTE,
      referenceId: dispute._id,
    });

    const populated = await Dispute.findById(dispute._id)
      .populate('transaction')
      .populate('product')
      .populate('raisedBy')
      .populate('againstUser')
      .populate('resolution.resolvedBy', 'name email role');

    return res.status(200).json({
      success: true,
      message: `Dispute resolved with decision: ${decision}`,
      dispute: populated,
    });
  } catch (error) {
    console.error('Admin resolve dispute error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error resolving dispute',
    });
  }
};

module.exports = {
  getAllDisputes,
  getDisputeById,
  updateDisputeStatus,
  resolveDispute,
};
