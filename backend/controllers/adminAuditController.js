const AuditLog = require('../models/AuditLog');
const { getAuditLogs } = require('../services/auditService');

/**
 * @desc    Get paginated platform audit logs with filters
 * @route   GET /api/admin/audit-logs
 * @access  Private (ADMIN only)
 */
const getAdminAuditLogs = async (req, res) => {
  try {
    const { page, limit, action, actor, entityType, search, dateFrom, dateTo } = req.query;

    const result = await getAuditLogs({
      page,
      limit,
      action,
      actor,
      entityType,
      search,
      dateFrom,
      dateTo,
    });

    return res.status(200).json({
      success: true,
      logs: result.logs,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Get Audit Logs error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error fetching audit logs',
      error: error.message,
    });
  }
};

/**
 * @desc    Get single audit log entry by ID or AuditID
 * @route   GET /api/admin/audit-logs/:id
 * @access  Private (ADMIN only)
 */
const getAdminAuditLogById = async (req, res) => {
  try {
    const { id } = req.params;

    let log = null;
    if (id.startsWith('AUD-')) {
      log = await AuditLog.findOne({ auditId: id }).lean();
    } else if (id.match(/^[0-9a-fA-F]{24}$/)) {
      log = await AuditLog.findById(id).lean();
    }

    if (!log) {
      return res.status(404).json({
        success: false,
        message: 'Audit log entry not found',
      });
    }

    return res.status(200).json({
      success: true,
      log,
    });
  } catch (error) {
    console.error('Get Audit Log Details error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error fetching audit log details',
      error: error.message,
    });
  }
};

module.exports = {
  getAdminAuditLogs,
  getAdminAuditLogById,
};
