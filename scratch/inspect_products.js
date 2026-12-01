const path = require('path');
const backendDir = 'c:/Users/prutv/OneDrive/Desktop/auction-project/backend';
const mongoose = require(path.join(backendDir, 'node_modules/mongoose'));
const dotenv = require(path.join(backendDir, 'node_modules/dotenv'));

dotenv.config({ path: path.join(backendDir, '.env') });

const Product = require(path.join(backendDir, 'models/Product'));
const User = require(path.join(backendDir, 'models/User'));
const Auction = require(path.join(backendDir, 'models/Auction'));

const inspect = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auction_trust_platform';
  await mongoose.connect(mongoUri);

  console.log('Connected to MongoDB');

  const products = await Product.find({}).sort({ createdAt: -1 }).lean();
  console.log(`Total products in DB: ${products.length}`);

  for (const p of products) {
    console.log(`Product ID: ${p._id}`);
    console.log(`  Title: ${p.title}`);
    console.log(`  Status: ${p.status}`);
    console.log(`  Seller: ${p.seller}`);
    console.log(`  Rejection Reason: ${p.rejectionReason}`);
    console.log(`  Created At: ${p.createdAt}`);
    
    const auction = await Auction.findOne({ product: p._id }).lean();
    if (auction) {
      console.log(`  Associated Auction ID: ${auction._id}`);
      console.log(`  Auction Status: ${auction.status}`);
    } else {
      console.log(`  Associated Auction: None`);
    }
    console.log('---');
  }

  await mongoose.disconnect();
};

inspect().catch(err => {
  console.error(err);
  process.exit(1);
});
