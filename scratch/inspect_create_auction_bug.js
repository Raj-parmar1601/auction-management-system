const path = require('path');
const backendDir = 'c:/Users/prutv/OneDrive/Desktop/auction-project/backend';
const mongoose = require(path.join(backendDir, 'node_modules/mongoose'));
const dotenv = require(path.join(backendDir, 'node_modules/dotenv'));

dotenv.config({ path: path.join(backendDir, '.env') });

const User = require(path.join(backendDir, 'models/User'));
const Product = require(path.join(backendDir, 'models/Product'));
const Auction = require(path.join(backendDir, 'models/Auction'));
const generateToken = require(path.join(backendDir, 'utils/generateToken'));

const API_BASE = 'http://localhost:5000/api';

const inspect = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auction_trust_platform';
  await mongoose.connect(mongoUri);

  console.log('=== INSPECTING ALL PRODUCTS AND CREATE AUCTION AVAILABILITY ===\n');

  const products = await Product.find({}).lean();
  console.log(`Total Products in DB: ${products.length}`);

  for (const p of products) {
    const seller = await User.findById(p.seller).lean();
    const auction = await Auction.findOne({ product: p._id }).lean();
    console.log(`Product: "${p.title}" (ID: ${p._id})`);
    console.log(`  Category: ${p.category}`);
    console.log(`  Status in DB: ${p.status}`);
    console.log(`  Seller Email: ${seller ? seller.email : 'UNKNOWN'}`);
    console.log(`  Associated Auction: ${auction ? `ID ${auction._id}, Status: ${auction.status}` : 'None'}`);

    if (seller) {
      const sellerToken = generateToken(seller._id, seller.role);
      const res = await fetch(`${API_BASE}/products/my-products?status=APPROVED`, {
        headers: { Authorization: `Bearer ${sellerToken}` },
      }).then(r => r.json());

      const foundInApi = res.products?.find(item => item._id.toString() === p._id.toString());
      console.log(`  API Response for status=APPROVED: ${foundInApi ? 'FOUND' : 'NOT FOUND'}`);
    }
    console.log('---');
  }

  await mongoose.disconnect();
};

inspect().catch(console.error);
