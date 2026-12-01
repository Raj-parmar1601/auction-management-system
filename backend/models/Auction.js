const mongoose = require('mongoose');

const allowedStatuses = ['DRAFT', 'SCHEDULED', 'LIVE', 'ENDED', 'CANCELLED'];

const auctionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Auction title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Associated Product reference is required'],
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Seller reference is required'],
    },
    startingPrice: {
      type: Number,
      required: [true, 'Starting price is required'],
      min: [0, 'Starting price cannot be negative'],
    },
    reservePrice: {
      type: Number,
      default: 0,
      min: [0, 'Reserve price cannot be negative'],
    },
    minBidIncrement: {
      type: Number,
      default: 100,
      min: [1, 'Minimum bid increment must be at least 1'],
    },
    highestBidAmount: {
      type: Number,
      default: 0,
    },
    highestBidder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    bidCount: {
      type: Number,
      default: 0,
    },
    startDate: {
      type: Date,
      required: [true, 'Auction start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'Auction end date is required'],
    },
    status: {
      type: String,
      enum: {
        values: allowedStatuses,
        message: '{VALUE} is not a valid auction status',
      },
      default: 'DRAFT',
    },
    isPublished: {
      type: Boolean,
      default: false,
    },
    viewsCount: {
      type: Number,
      default: 0,
    },
    winner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    winningAmount: {
      type: Number,
      default: 0,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    deletionReason: {
      type: String,
      enum: ['OWNER_DELETED', 'OFFLINE_SOLD', null],
      default: null,
    },
    offlineSold: {
      type: Boolean,
      default: false,
    },
    offlineSoldAt: {
      type: Date,
      default: null,
    },
    manualEnded: {
      type: Boolean,
      default: false,
    },
    endedAt: {
      type: Date,
      default: null,
    },
    endedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    closureReason: {
      type: String,
      default: '',
    },
    closureReasonDetails: {
      type: String,
      default: '',
    },
    previousStatus: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

auctionSchema.index({ seller: 1, createdAt: -1 });
auctionSchema.index({ product: 1 });
auctionSchema.index({ status: 1, startDate: 1, endDate: 1 });
auctionSchema.index({ isDeleted: 1, offlineSold: 1, manualEnded: 1 });

const Auction = mongoose.model('Auction', auctionSchema);

module.exports = Auction;
module.exports.allowedStatuses = allowedStatuses;
