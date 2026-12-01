const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    auditId: {
      type: String,
      unique: true,
      index: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
      default: null,
    },
    actorRole: {
      type: String,
      enum: ['ADMIN', 'SELLER', 'BUYER', 'SYSTEM', 'GUEST', 'UNAUTHENTICATED'],
      default: 'UNAUTHENTICATED',
      index: true,
    },
    actorName: {
      type: String,
      default: 'Anonymous',
    },
    actorEmail: {
      type: String,
      default: '',
    },
    action: {
      type: String,
      required: true,
      index: true,
    },
    entityType: {
      type: String,
      enum: ['User', 'Product', 'Auction', 'Bid', 'Transaction', 'Dispute', 'Review', 'Notification', 'System'],
      required: true,
      index: true,
    },
    entityId: {
      type: String,
      default: null,
      index: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    ipAddress: {
      type: String,
      default: '127.0.0.1',
    },
    userAgent: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // Immutable audit records
  }
);

// Auto-generate auditId if not provided
auditLogSchema.pre('save', function (next) {
  if (!this.auditId) {
    const timestamp = Date.now().toString(36).toUpperCase();
    const randomHex = Math.random().toString(36).substring(2, 6).toUpperCase();
    this.auditId = `AUD-${timestamp}-${randomHex}`;
  }
  next();
});

// Composite indexes for fast query filtering in Admin Audit Logs
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ entityType: 1, createdAt: -1 });
auditLogSchema.index({ actor: 1, createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
