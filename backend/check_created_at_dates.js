const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

const connectDB = async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auction_trust_platform');
};

const run = async () => {
  try {
    await connectDB();
    console.log('Connected to MongoDB');

    const Auction = require('./models/Auction');
    const Bid = require('./models/Bid');
    const Transaction = require('./models/Transaction');

    const now = new Date();
    console.log(`Current Time (now): ${now.toISOString()} / ${now.toLocaleString()}`);

    const b30d = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    console.log(`30d Boundary (now - 30 days): ${b30d.toISOString()} / ${b30d.toLocaleString()}`);

    console.log('\n--- AUCTIONS CREATED AT ---');
    const auctions = await Auction.find({}).lean();
    auctions.forEach(a => {
      console.log(`Auction ${a._id} (${a.title}): createdAt = ${a.createdAt} (>= 30d? ${new Date(a.createdAt) >= b30d})`);
    });

    console.log('\n--- BIDS CREATED AT ---');
    const bids = await Bid.find({}).lean();
    bids.forEach(b => {
      console.log(`Bid ${b._id} (amount: ${b.amount}): createdAt = ${b.createdAt} (>= 30d? ${new Date(b.createdAt) >= b30d})`);
    });

    console.log('\n--- TRANSACTIONS CREATED AT ---');
    const txns = await Transaction.find({}).lean();
    txns.forEach(t => {
      console.log(`Transaction ${t.transactionId} (amount: ${t.amount}): createdAt = ${t.createdAt} (>= 30d? ${new Date(t.createdAt) >= b30d})`);
    });

    process.exit(0);
  } catch (err) {
    console.error('Error checking dates:', err);
    process.exit(1);
  }
};

run();
