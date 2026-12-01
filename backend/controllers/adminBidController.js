const Bid = require('../models/Bid');

/**
 * @desc    Get all bids across platform for Admin audit
 * @route   GET /api/admin/bids
 * @access  Private (ADMIN only)
 */
const getAllBids = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 15;
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.status) {
      filter.status = req.query.status.toUpperCase();
    }

    const total = await Bid.countDocuments(filter);
    const bids = await Bid.find(filter)
      .populate('bidder', 'name email role trustScore')
      .populate({
        path: 'auction',
        select: 'title highestBidAmount status seller',
        populate: { path: 'seller', select: 'name email' },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    return res.status(200).json({
      success: true,
      bids,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    console.error('Admin get all bids error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving bids audit log',
    });
  }
};

module.exports = {
  getAllBids,
};
