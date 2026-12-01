const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

const connectDB = async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auction_trust_platform');
};

const User = require('./models/User');
const Product = require('./models/Product');
const Auction = require('./models/Auction');
const Bid = require('./models/Bid');
const Transaction = require('./models/Transaction');
const Review = require('./models/Review');
const Dispute = require('./models/Dispute');
const Notification = require('./models/Notification');
const { checkAndResolveExpiredAuctions } = require('./utils/auctionStatus');

const getDateBoundary = (dateRange) => {
  const now = new Date();
  switch (dateRange) {
    case 'today': {
      const todayStart = new Date(now);
      todayStart.setHours(0, 0, 0, 0);
      return todayStart;
    }
    case '7d':
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    case '30d':
      return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    case '90d':
      return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    case 'all':
    default:
      return new Date(0);
  }
};

const getPlatformOverviewTest = async (dateRange = '30d') => {
  await checkAndResolveExpiredAuctions();

  const boundary = getDateBoundary(dateRange);
  const dateFilter = dateRange === 'all' ? {} : { createdAt: { $gte: boundary } };

  // 1. User Metrics
  const [
    totalUsers,
    buyersCount,
    sellersCount,
    adminsCount,
    blockedCount,
    verifiedCount,
    newUsersInPeriod,
    trustAgg,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'BUYER' }),
    User.countDocuments({ role: 'SELLER' }),
    User.countDocuments({ role: 'ADMIN' }),
    User.countDocuments({ isBlocked: true }),
    User.countDocuments({ isVerified: true }),
    User.countDocuments(dateFilter),
    User.aggregate([
      {
        $group: {
          _id: null,
          avgTrust: { $avg: '$trustScore' },
          tier1: { $sum: { $cond: [{ $lte: ['$trustScore', 20] }, 1, 0] } },
          tier2: {
            $sum: {
              $cond: [
                { $and: [{ $gt: ['$trustScore', 20] }, { $lte: ['$trustScore', 40] }] },
                1,
                0,
              ],
            },
          },
          tier3: {
            $sum: {
              $cond: [
                { $and: [{ $gt: ['$trustScore', 40] }, { $lte: ['$trustScore', 60] }] },
                1,
                0,
              ],
            },
          },
          tier4: {
            $sum: {
              $cond: [
                { $and: [{ $gt: ['$trustScore', 60] }, { $lte: ['$trustScore', 80] }] },
                1,
                0,
              ],
            },
          },
          tier5: { $sum: { $cond: [{ $gt: ['$trustScore', 80] }, 1, 0] } },
        },
      },
    ]),
  ]);

  // 2. Product Metrics
  const [
    totalProducts,
    draftProducts,
    pendingProducts,
    approvedProducts,
    rejectedProducts,
  ] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ status: 'DRAFT' }),
    Product.countDocuments({ status: 'PENDING_APPROVAL' }),
    Product.countDocuments({ status: 'APPROVED' }),
    Product.countDocuments({ status: 'REJECTED' }),
  ]);

  // 3. Auction Metrics
  const [
    totalAuctions,
    liveAuctions,
    scheduledAuctions,
    endedAuctions,
    draftAuctions,
    cancelledAuctions,
  ] = await Promise.all([
    Auction.countDocuments(dateFilter),
    Auction.countDocuments({ status: 'LIVE', ...dateFilter }),
    Auction.countDocuments({ status: 'SCHEDULED', ...dateFilter }),
    Auction.countDocuments({ status: 'ENDED', ...dateFilter }),
    Auction.countDocuments({ status: 'DRAFT', ...dateFilter }),
    Auction.countDocuments({ status: 'CANCELLED', ...dateFilter }),
  ]);

  // 4. Bid Metrics
  const [
    totalBids,
    winningBids,
    wonBids,
    outbidBids,
    lostBids,
  ] = await Promise.all([
    Bid.countDocuments(dateFilter),
    Bid.countDocuments({ status: 'WINNING', ...dateFilter }),
    Bid.countDocuments({ status: 'WON', ...dateFilter }),
    Bid.countDocuments({ status: 'OUTBID', ...dateFilter }),
    Bid.countDocuments({ status: 'LOST', ...dateFilter }),
  ]);

  // 5. Deal / Transaction Metrics
  const [
    completedDeals,
    confirmedDeals,
    pendingDeals,
    disputedDeals,
    cancelledDeals,
    dealValAgg,
  ] = await Promise.all([
    Transaction.countDocuments({ transactionStatus: 'COMPLETED', ...dateFilter }),
    Transaction.countDocuments({ transactionStatus: 'CONFIRMED', ...dateFilter }),
    Transaction.countDocuments({ transactionStatus: 'PENDING', ...dateFilter }),
    Transaction.countDocuments({ transactionStatus: 'DISPUTED', ...dateFilter }),
    Transaction.countDocuments({ transactionStatus: 'CANCELLED', ...dateFilter }),
    Transaction.aggregate([
      { $match: { transactionStatus: 'COMPLETED', ...dateFilter } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);

  const completedDealValue = dealValAgg[0]?.total || 0;

  // 6. Dispute Metrics
  const [
    totalDisputes,
    openDisputes,
    underReviewDisputes,
    waitingResponseDisputes,
    resolvedDisputes,
    cancelledDisputes,
    disputeDecisionsAgg,
  ] = await Promise.all([
    Dispute.countDocuments(dateFilter),
    Dispute.countDocuments({ status: 'OPEN', ...dateFilter }),
    Dispute.countDocuments({ status: 'UNDER_REVIEW', ...dateFilter }),
    Dispute.countDocuments({ status: 'WAITING_FOR_RESPONSE', ...dateFilter }),
    Dispute.countDocuments({ status: { $in: ['RESOLVED_BUYER', 'RESOLVED_SELLER'] }, ...dateFilter }),
    Dispute.countDocuments({ status: 'CANCELLED', ...dateFilter }),
    Dispute.aggregate([
      { $match: { status: { $in: ['RESOLVED_BUYER', 'RESOLVED_SELLER'] }, ...dateFilter } },
      { $group: { _id: '$resolution.decision', count: { $sum: 1 } } },
    ]),
  ]);

  // 7. Review / Seller Rating Metrics
  const reviewCount = await Review.countDocuments(dateFilter);
  let averageSellerRating = null;
  if (reviewCount > 0) {
    const reviewAgg = await Review.aggregate([
      { $match: dateFilter },
      { $group: { _id: null, avgRating: { $avg: '$rating' } } },
    ]);
    if (reviewAgg[0]?.avgRating) {
      averageSellerRating = Number(reviewAgg[0].avgRating.toFixed(1));
    }
  }

  // 8. Top Sellers
  const topSellers = await User.find({ role: 'SELLER', isBlocked: false })
    .select('name trustScore averageRating isVerified')
    .sort({ trustScore: -1 })
    .limit(5);

  // 9. Top Auctions
  const topAuctions = await Auction.find(dateFilter)
    .sort({ bidCount: -1, highestBidAmount: -1 })
    .limit(5)
    .select('title status bidCount highestBidAmount startingPrice');

  // 10. Recent Platform Activity
  const recentActivity = await Notification.find({
    type: { $in: ['DISPUTE_RAISED', 'PRODUCT_APPROVED', 'PRODUCT_REJECTED', 'AUCTION_WON', 'AUCTION_ENDED', 'SYSTEM'] },
  })
    .select('notificationId type title message referenceType createdAt')
    .sort({ createdAt: -1 })
    .limit(8);

  const trustStats = trustAgg[0] || {
    avgTrust: 50,
    tier1: 0,
    tier2: 0,
    tier3: 0,
    tier4: 0,
    tier5: 0,
  };

  const decisionsMap = {};
  disputeDecisionsAgg.forEach((d) => {
    if (d._id) decisionsMap[d._id] = d.count;
  });

  return {
    dateRange,
    users: {
      total: totalUsers,
      buyers: buyersCount,
      sellers: sellersCount,
      admins: adminsCount,
      blocked: blockedCount,
      verified: verifiedCount,
      newInPeriod: newUsersInPeriod,
    },
    products: {
      total: totalProducts,
      draft: draftProducts,
      pending: pendingProducts,
      approved: approvedProducts,
      rejected: rejectedProducts,
    },
    auctions: {
      total: totalAuctions,
      live: liveAuctions,
      scheduled: scheduledAuctions,
      ended: endedAuctions,
      draft: draftAuctions,
      cancelled: cancelledAuctions,
    },
    bids: {
      total: totalBids,
      winning: winningBids,
      won: wonBids,
      outbid: outbidBids,
      lost: lostBids,
    },
    deals: {
      completed: completedDeals,
      confirmed: confirmedDeals,
      pending: pendingDeals,
      disputed: disputedDeals,
      cancelled: cancelledDeals,
      completedDealValue,
    },
    disputes: {
      total: totalDisputes,
      open: openDisputes,
      underReview: underReviewDisputes,
      waitingResponse: waitingResponseDisputes,
      resolved: resolvedDisputes,
      cancelled: cancelledDisputes,
      decisions: {
        favorBuyer: decisionsMap.FAVOR_BUYER || 0,
        favorSeller: decisionsMap.FAVOR_SELLER || 0,
        noAction: decisionsMap.NO_ACTION || 0,
        warningSeller: decisionsMap.WARNING_SELLER || 0,
      },
    },
    trust: {
      averageScore: Number((trustStats.avgTrust || 50).toFixed(1)),
      averageSellerRating,
      distribution: {
        tier1: trustStats.tier1 || 0,
        tier2: trustStats.tier2 || 0,
        tier3: trustStats.tier3 || 0,
        tier4: trustStats.tier4 || 0,
        tier5: trustStats.tier5 || 0,
      },
    },
    topSellers,
    topAuctions,
    recentActivity,
  };
};

const run = async () => {
  try {
    await connectDB();
    console.log('Connected to MongoDB');

    const res30d = await getPlatformOverviewTest('30d');
    console.log('\n=== TEST RESULT FOR dateRange=30d ===');
    console.log(JSON.stringify(res30d, null, 2));

    const resAll = await getPlatformOverviewTest('all');
    console.log('\n=== TEST RESULT FOR dateRange=all ===');
    console.log(JSON.stringify(resAll, null, 2));

    process.exit(0);
  } catch (err) {
    console.error('Error running test script:', err);
    process.exit(1);
  }
};

run();
