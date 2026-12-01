const mongoose = require('mongoose');

const allowedDisputeReasons = [
  'PRODUCT_NOT_AS_DESCRIBED',
  'PRODUCT_CONDITION_ISSUE',
  'WRONG_PRODUCT',
  'TRANSACTION_PROBLEM',
  'USER_BEHAVIOR',
  'OTHER',
];

const allowedDisputeStatuses = [
  'OPEN',
  'UNDER_REVIEW',
  'WAITING_FOR_RESPONSE',
  'RESOLVED_BUYER',
  'RESOLVED_SELLER',
  'REJECTED',
  'CANCELLED',
];

const allowedDisputePriorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

const allowedResolutionDecisions = [
  'NO_ACTION',
  'WARNING_BUYER',
  'WARNING_SELLER',
  'FAVOR_BUYER',
  'FAVOR_SELLER',
  'CANCEL_TRANSACTION',
];

const disputeSchema = new mongoose.Schema(
  {
    disputeId: {
      type: String,
      required: [true, 'Dispute ID is required'],
      unique: true,
      trim: true,
    },
    transaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction',
      required: false,
    },
    auction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Auction',
      required: false,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product reference is required'],
    },
    raisedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Dispute initiator (raisedBy) is required'],
    },
    againstUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Dispute target (againstUser) is required'],
    },
    reason: {
      type: String,
      required: [true, 'Dispute reason is required'],
      enum: {
        values: allowedDisputeReasons,
        message: '{VALUE} is not a valid dispute reason',
      },
    },
    description: {
      type: String,
      required: [true, 'Dispute description is required'],
      minlength: [20, 'Description must be at least 20 characters'],
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: allowedDisputeStatuses,
        message: '{VALUE} is not a valid dispute status',
      },
      default: 'OPEN',
    },
    priority: {
      type: String,
      enum: {
        values: allowedDisputePriorities,
        message: '{VALUE} is not a valid dispute priority',
      },
      default: 'MEDIUM',
    },
    resolution: {
      decision: {
        type: String,
        enum: {
          values: allowedResolutionDecisions,
          message: '{VALUE} is not a valid resolution decision',
        },
        default: null,
      },
      note: {
        type: String,
        default: null,
      },
      resolvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
      resolvedAt: {
        type: Date,
        default: null,
      },
    },
    trustPenalized: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
disputeSchema.index({ raisedBy: 1, createdAt: -1 });
disputeSchema.index({ againstUser: 1, createdAt: -1 });
disputeSchema.index({ product: 1 });
disputeSchema.index({ status: 1 });
disputeSchema.index({ priority: 1 });

const Dispute = mongoose.model('Dispute', disputeSchema);

module.exports = Dispute;
module.exports.allowedDisputeReasons = allowedDisputeReasons;
module.exports.allowedDisputeStatuses = allowedDisputeStatuses;
module.exports.allowedDisputePriorities = allowedDisputePriorities;
module.exports.allowedResolutionDecisions = allowedResolutionDecisions;
