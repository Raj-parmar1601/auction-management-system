const { getPlatformOverview } = require('../services/analyticsService');

const VALID_DATE_RANGES = ['today', '7d', '30d', '90d', 'all'];

/**
 * @desc    Get complete platform analytics and insights for Admin
 * @route   GET /api/admin/analytics/overview
 * @access  Private (ADMIN only)
 */
const getAnalyticsOverview = async (req, res) => {
  try {
    const dateRange = (req.query.dateRange || '30d').toLowerCase();

    if (!VALID_DATE_RANGES.includes(dateRange)) {
      return res.status(400).json({
        success: false,
        message: `Invalid date range. Allowed options: ${VALID_DATE_RANGES.join(', ')}`,
      });
    }

    const overview = await getPlatformOverview(dateRange);

    return res.status(200).json({
      success: true,
      analytics: overview,
    });
  } catch (error) {
    console.error('Admin Analytics error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving platform analytics',
      error: error.message,
    });
  }
};

module.exports = {
  getAnalyticsOverview,
};
