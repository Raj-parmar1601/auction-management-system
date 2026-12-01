const mongoose = require('mongoose');

const disputeResponseSchema = new mongoose.Schema(
  {
    dispute: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dispute',
      required: [true, 'Dispute reference is required'],
    },
    respondedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Respondent reference is required'],
    },
    message: {
      type: String,
      required: [true, 'Response message is required'],
      minlength: [10, 'Response message must be at least 10 characters'],
      maxlength: [3000, 'Response message cannot exceed 3000 characters'],
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

disputeResponseSchema.index({ dispute: 1, createdAt: 1 });

const DisputeResponse = mongoose.model('DisputeResponse', disputeResponseSchema);

module.exports = DisputeResponse;
