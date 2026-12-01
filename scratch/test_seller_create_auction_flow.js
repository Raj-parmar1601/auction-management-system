const path = require('path');
const backendDir = 'c:/Users/prutv/OneDrive/Desktop/auction-project/backend';
const mongoose = require(path.join(backendDir, 'node_modules/mongoose'));
const dotenv = require(path.join(backendDir, 'node_modules/dotenv'));

dotenv.config({ path: path.join(backendDir, '.env') });

const User = require(path.join(backendDir, 'models/User'));
const Product = require(path.join(backendDir, 'models/Product'));
const generateToken = require(path.join(backendDir, 'utils/generateToken'));

const API_BASE = 'http://localhost:5000/api';

const testFlow = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auction_trust_platform';
  await mongoose.connect(mongoUri);

  console.log('=== TESTING CREATE AUCTION FLOW FOR APPROVED PRODUCT ===\n');

  // Seller of CHESS BOARD
  const seller = await User.findById('6aae1cfd3d91d8f96e65ab8a');
  console.log('Seller:', seller.name, seller.email);

  const sellerToken = generateToken(seller._id, seller.role);

  // 1. Fetch approved products via API as used in CreateAuction.jsx
  console.log('\n1. Fetching approved products via API (getSellerProducts / getMyProducts?status=APPROVED)...');
  const res = await fetch(`${API_BASE}/products/my-products?status=APPROVED`, {
    headers: { Authorization: `Bearer ${sellerToken}` },
  }).then(r => r.json());

  console.log('API Response success:', res.success);
  console.log('Total Approved Products returned by API:', res.products?.length);

  if (res.products && res.products.length > 0) {
    res.products.forEach(p => {
      console.log(`  - Product "${p.title}" | Category: "${p.category}" | Status: "${p.status}" | Auction:`, p.auction);
    });
  }

  // 2. Test backend auction creation endpoint for CHESS BOARD (6aba8750aa501a74d4686558)
  console.log('\n2. Testing POST /api/auctions for CHESS BOARD...');
  const createAuctionRes = await fetch(`${API_BASE}/auctions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${sellerToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title: 'Chess Board Championship Auction',
      description: 'Official tournament chess board with handcrafted wooden pieces',
      productId: '6aba8750aa501a74d4686558',
      startingPrice: 1500,
      reservePrice: 3000,
      minBidIncrement: 100,
      startDate: new Date(Date.now() + 60000).toISOString(),
      endDate: new Date(Date.now() + 86400000).toISOString(),
    }),
  }).then(r => r.json());

  console.log('Backend Create Auction Endpoint Response:', createAuctionRes);

  await mongoose.disconnect();
};

testFlow().catch(console.error);
