const mongoose = require('../backend/node_modules/mongoose');
require('../backend/node_modules/dotenv').config({ path: './backend/.env' });

const Transaction = require('../backend/models/Transaction');
const User = require('../backend/models/User');

async function testTransactions() {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/auction-trust';
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    const totalTxns = await Transaction.countDocuments({});
    console.log(`Total transactions in DB: ${totalTxns}`);

    const buyers = await User.find({ role: 'BUYER' }).limit(3);
    const sellers = await User.find({ role: 'SELLER' }).limit(3);

    for (const buyer of buyers) {
      const bTxns = await Transaction.find({ buyer: buyer._id });
      console.log(`Buyer ${buyer.name} (${buyer._id}) has ${bTxns.length} transactions`);
    }

    for (const seller of sellers) {
      const sTxns = await Transaction.find({ seller: seller._id });
      console.log(`Seller ${seller.name} (${seller._id}) has ${sTxns.length} transactions`);
    }

    console.log('DB Check complete - zero modifications performed.');
    await mongoose.disconnect();
  } catch (err) {
    console.error('Error during DB verification test:', err);
    process.exit(1);
  }
}

testTransactions();
