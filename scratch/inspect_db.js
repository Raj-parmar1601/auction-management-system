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

    const Auction = require('../backend/models/Auction');
    const Bid = require('../backend/models/Bid');
    const Transaction = require('../backend/models/Transaction');

    const auctions = await Auction.find({}).lean();
    console.log(`Total Auctions in DB: ${auctions.length}`);

    for (const a of auctions) {
      console.log('\n----------------------------------------');
      console.log(`Auction ID: ${a._id}`);
      console.log(`Title: ${a.title}`);
      console.log(`DB Status: ${a.status}`);
      console.log(`StartDate: ${a.startDate}`);
      console.log(`EndDate: ${a.endDate}`);
      console.log(`IsExpired (now >= endDate): ${new Date() >= new Date(a.endDate)}`);
      console.log(`Winner: ${a.winner}`);
      console.log(`WinningAmount: ${a.winningAmount}`);
      console.log(`HighestBidAmount: ${a.highestBidAmount}`);
      console.log(`BidCount: ${a.bidCount}`);
      console.log(`Product: ${a.product}`);
      console.log(`Seller: ${a.seller}`);

      const bids = await Bid.find({ auction: a._id }).lean();
      console.log(`Bids Count: ${bids.length}`);
      bids.forEach((b, idx) => {
        console.log(`  Bid #${idx + 1}: ID=${b._id}, amount=${b.amount}, status=${b.status}, bidder=${b.bidder}`);
      });

      const txns = await Transaction.find({ auction: a._id }).lean();
      console.log(`Transactions for this Auction: ${txns.length}`);
      txns.forEach((t) => console.log(`  Txn ID: ${t.transactionId}, status: ${t.transactionStatus}, amount: ${t.amount}`));
    }

    const totalTxns = await Transaction.countDocuments();
    console.log(`\nTotal Transactions in DB: ${totalTxns}`);

    process.exit(0);
  } catch (err) {
    console.error('Error during DB inspection:', err);
    process.exit(1);
  }
};

run();
