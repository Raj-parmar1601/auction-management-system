const mongoose = require('mongoose');

const allowedBidStatuses = ['WINNING', 'OUTBID', 'WON', 'LOST'];

const bidSchema = new mongoose.Schema(
  {
    auction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Auction',
      required: [true, 'Auction reference is required'],
    },
    bidder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Bidder reference is required'],
    },
    amount: {
      type: Number,
      required: [true, 'Bid amount is required'],
      min: [0, 'Bid amount cannot be negative'],
    },
    status: {
      type: String,
      enum: {
        values: allowedBidStatuses,
        message: '{VALUE} is not a valid bid status',
      },
      default: 'WINNING',
    },
    isAutobid: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

bidSchema.index({ auction: 1, amount: -1 });
bidSchema.index({ bidder: 1, createdAt: -1 });

const Bid = mongoose.model('Bid', bidSchema);

module.exports = Bid;
module.exports.allowedBidStatuses = allowedBidStatuses;
