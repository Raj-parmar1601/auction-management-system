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

const runFullTest = async () => {
  console.log('=== END-TO-END CREATE AUCTION VERIFICATION TEST ===\n');

  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auction_trust_platform';
  await mongoose.connect(mongoUri);

  const admin = await User.findOne({ role: 'ADMIN' });
  const seller = await User.findOne({ role: 'SELLER' });

  const adminToken = generateToken(admin._id, admin.role);
  const sellerToken = generateToken(seller._id, seller.role);

  // STEP 1: Seller creates product (Draft) & Submits for Review
  console.log('1. Seller creates product & submits for review...');
  const createProdRes = await fetch(`${API_BASE}/products`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${sellerToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title: 'Vintage Leather Sports Jacket',
      description: 'Authentic 1980s leather sports jacket in pristine condition',
      category: 'Sports',
      condition: 'LIKE_NEW',
      brand: 'ClassicSports',
      model: 'J-80',
      location: 'Warehouse A',
      images: ['/uploads/products/sports-jacket.jpg'],
    }),
  }).then(r => r.json());

  const testProdId = createProdRes.product._id;

  const submitProdRes = await fetch(`${API_BASE}/products/${testProdId}/submit`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${sellerToken}` },
  }).then(r => r.json());

  console.log(`✓ Product Submitted: ID = ${testProdId}, Status = "${submitProdRes.product.status}" (Expected: PENDING_APPROVAL)`);

  // STEP 2 & 3: Admin Approves product & Verify MongoDB
  console.log('\n2. Admin approves product...');
  const approveRes = await fetch(`${API_BASE}/admin/products/${testProdId}/approve`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
  }).then(r => r.json());

  const dbProduct = await Product.findById(testProdId);
  console.log(`✓ Admin Approval Success: ${approveRes.success}, MongoDB Status = "${dbProduct.status}" (Expected: APPROVED)`);

  // STEP 4 & 5: Seller opens My Product Listings
  console.log('\n3. Seller opens My Product Listings...');
  const myProductsRes = await fetch(`${API_BASE}/products/my-products?status=APPROVED`, {
    headers: { Authorization: `Bearer ${sellerToken}` },
  }).then(r => r.json());

  const foundInMyProducts = myProductsRes.products.find(p => p._id === testProdId);
  console.log(`✓ Found in My Products (Approved): ${Boolean(foundInMyProducts)}, Status = "${foundInMyProducts?.status}"`);

  // STEP 6 & 7: Seller opens Create Auction & Product appears in selector list
  console.log('\n4. Seller opens /seller/auctions/create...');
  const createAuctionProductList = await fetch(`${API_BASE}/products/my-products?status=APPROVED`, {
    headers: { Authorization: `Bearer ${sellerToken}` },
  }).then(r => r.json());

  const foundInCreateAuctionSelector = createAuctionProductList.products.find(p => p._id === testProdId);
  console.log(`✓ Product appears in Create Auction selector: ${Boolean(foundInCreateAuctionSelector)}`);

  // STEP 8-11: Select product, configure fields, and create auction
  console.log('\n5. Creating auction for approved product...');
  const createAuctionRes = await fetch(`${API_BASE}/auctions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${sellerToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title: 'Auction: Vintage Leather Sports Jacket',
      description: 'Auction listing for vintage leather jacket',
      productId: testProdId,
      startingPrice: 2000,
      reservePrice: 4000,
      minBidIncrement: 200,
      startDate: new Date(Date.now() + 60000).toISOString(),
      endDate: new Date(Date.now() + 86400000).toISOString(),
    }),
  }).then(r => r.json());

  const testAuctionId = createAuctionRes.auction?._id;
  console.log(`✓ Auction Created Successfully: ${createAuctionRes.success}, Auction ID = ${testAuctionId}, Status = "${createAuctionRes.auction?.status}"`);

  // STEP 12: Verify product remains APPROVED
  const postAuctionDbProd = await Product.findById(testProdId);
  console.log(`✓ Product Status in MongoDB after auction creation: "${postAuctionDbProd.status}" (Expected: APPROVED)`);

  // STEP 13 & 14: Verify auction listing works & Buyer marketplace remains active
  const publicMarketplaceRes = await fetch(`${API_BASE}/products`).then(r => r.json());
  const foundInMarketplace = publicMarketplaceRes.products.find(p => p._id === testProdId);
  console.log(`✓ Public Marketplace Listing: Found = ${Boolean(foundInMarketplace)}, Status = "${foundInMarketplace?.status}"`);

  // Clean up test data
  if (testAuctionId) await Auction.findByIdAndDelete(testAuctionId);
  if (testProdId) await Product.findByIdAndDelete(testProdId);

  console.log('\n✓ Cleaned up test records.');

  await mongoose.disconnect();
};

runFullTest().catch(console.error);
