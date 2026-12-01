const AuditLog = require('../models/AuditLog');

/**
 * Sanitizes metadata object to ensure zero sensitive data (passwords, tokens, secrets) is persisted
 */
const sanitizeMetadata = (meta) => {
  if (!meta || typeof meta !== 'object') return {};

  const clean = { ...meta };
  const sensitiveKeys = [
    'password',
    'passwordHash',
    'token',
    'jwt',
    'secret',
    'authorization',
    'apiKey',
    'credit',
    'card',
    'cvv',
  ];

  for (const key of Object.keys(clean)) {
    if (sensitiveKeys.some((s) => key.toLowerCase().includes(s))) {
      delete clean[key];
    } else if (typeof clean[key] === 'object' && clean[key] !== null) {
      clean[key] = sanitizeMetadata(clean[key]);
    }
  }

  return clean;
};

/**
 * Creates an immutable audit log entry for platform events
 */
const createAuditLog = async ({
  actor = null,
  actorRole = null,
  actorName = null,
  actorEmail = null,
  action,
  entityType,
  entityId = null,
  description,
  metadata = {},
  req = null,
}) => {
  try {
    let finalActor = actor;
    let finalRole = actorRole || 'UNAUTHENTICATED';
    let finalName = actorName || 'Anonymous';
    let finalEmail = actorEmail || '';
    let ipAddress = '127.0.0.1';
    let userAgent = '';

    if (req) {
      ipAddress =
        req.headers['x-forwarded-for']?.split(',')[0].trim() ||
        req.socket?.remoteAddress ||
        req.ip ||
        '127.0.0.1';
      userAgent = req.headers['user-agent'] || '';

      if (req.user) {
        finalActor = finalActor || req.user._id || req.user.id;
        finalRole = finalRole !== 'UNAUTHENTICATED' ? finalRole : req.user.role;
        finalName = finalName !== 'Anonymous' ? finalName : req.user.name;
        finalEmail = finalEmail || req.user.email;
      }
    }

    const logEntry = new AuditLog({
      actor: finalActor,
      actorRole: finalRole,
      actorName: finalName,
      actorEmail: finalEmail,
      action,
      entityType,
      entityId: entityId ? String(entityId) : null,
      description,
      metadata: sanitizeMetadata(metadata),
      ipAddress,
      userAgent,
    });

    await logEntry.save();
    return logEntry;
  } catch (error) {
    console.error('AuditLog creation error (non-fatal):', error.message);
    return null;
  }
};

/**
 * Retrieves paginated audit logs with search and filters (ADMIN only)
 */
const getAuditLogs = async ({
  page = 1,
  limit = 20,
  action = '',
  actor = '',
  entityType = '',
  search = '',
  dateFrom = '',
  dateTo = '',
} = {}) => {
  const query = {};

  if (action) {
    query.action = action;
  }

  if (actor) {
    query.actor = actor;
  }

  if (entityType) {
    query.entityType = entityType;
  }

  if (dateFrom || dateTo) {
    query.createdAt = {};
    if (dateFrom) {
      query.createdAt.$gte = new Date(dateFrom);
    }
    if (dateTo) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      query.createdAt.$lte = end;
    }
  }

  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    query.$or = [
      { auditId: regex },
      { action: regex },
      { description: regex },
      { actorName: regex },
      { actorEmail: regex },
      { entityId: regex },
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [total, logs] = await Promise.all([
    AuditLog.countDocuments(query),
    AuditLog.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
  ]);

  const totalPages = Math.ceil(total / limitNum) || 1;

  return {
    logs,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages,
      pages: totalPages,
    },
  };
};

module.exports = {
  createAuditLog,
  getAuditLogs,
  sanitizeMetadata,
};
