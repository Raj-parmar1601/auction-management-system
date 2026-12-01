const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../backend/.env') });

const connectDB = async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auction_trust_platform');
};

const run = async () => {
  try {
    await connectDB();
    console.log('Connected to MongoDB');

    const User = require('../backend/models/User');
    const Product = require('../backend/models/Product');
    const Auction = require('../backend/models/Auction');
    const Bid = require('../backend/models/Bid');
    const Transaction = require('../backend/models/Transaction');
    const Review = require('../backend/models/Review');
    const Dispute = require('../backend/models/Dispute');

    console.log('--- MONGO DB REAL DATA COUNTS ---');
    console.log(`Users Total: ${await User.countDocuments()}`);
    console.log(`Products Total: ${await Product.countDocuments()}`);
    console.log(`Auctions Total: ${await Auction.countDocuments()}`);
    console.log(`  - Live: ${await Auction.countDocuments({ status: 'LIVE' })}`);
    console.log(`  - Scheduled: ${await Auction.countDocuments({ status: 'SCHEDULED' })}`);
    console.log(`  - Ended: ${await Auction.countDocuments({ status: 'ENDED' })}`);
    console.log(`  - Draft: ${await Auction.countDocuments({ status: 'DRAFT' })}`);
    console.log(`  - Cancelled: ${await Auction.countDocuments({ status: 'CANCELLED' })}`);

    console.log(`Bids Total: ${await Bid.countDocuments()}`);
    console.log(`  - Won: ${await Bid.countDocuments({ status: 'WON' })}`);
    console.log(`  - Winning: ${await Bid.countDocuments({ status: 'WINNING' })}`);
    console.log(`  - Outbid: ${await Bid.countDocuments({ status: 'OUTBID' })}`);
    console.log(`  - Lost: ${await Bid.countDocuments({ status: 'LOST' })}`);

    console.log(`Transactions Total: ${await Transaction.countDocuments()}`);
    const txnVal = await Transaction.aggregate([
      { $match: { transactionStatus: 'COMPLETED' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
    console.log(`  - Completed Transactions Value: ₹${txnVal[0]?.total || 0}`);

    console.log(`Reviews Total: ${await Review.countDocuments()}`);
    console.log(`Disputes Total: ${await Dispute.countDocuments()}`);

    process.exit(0);
  } catch (err) {
    console.error('Error during analytics inspection:', err);
    process.exit(1);
  }
};

run();
