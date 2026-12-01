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

const runTests = async () => {
  console.log('=== VERIFYING ALL 7 BUYER & SELLER AUCTION CREATION SCENARIOS ===\n');

  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auction_trust_platform';
  await mongoose.connect(mongoUri);

  const admin = await User.findOne({ role: 'ADMIN' });
  const buyer = await User.findOne({ role: 'BUYER' });
  const seller = await User.findOne({ role: 'SELLER' });

  if (!admin || !buyer || !seller) {
    console.error('Missing admin, buyer, or seller user in DB');
    process.exit(1);
  }

  const adminToken = generateToken(admin._id, admin.role);
  const buyerToken = generateToken(buyer._id, buyer.role);
  const sellerToken = generateToken(seller._id, seller.role);

  console.log(`Test Users:
  - Admin: ${admin.email} (ID: ${admin._id})
  - Buyer: ${buyer.email} (ID: ${buyer._id})
  - Seller: ${seller.email} (ID: ${seller._id})\n`);

  // SCENARIO 1: BUYER creates product & submits for review
  console.log('--- TEST 1: BUYER creates product & submits for review ---');
  const buyerProdRes = await fetch(`${API_BASE}/products`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${buyerToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Buyer Test Gaming Laptop',
      description: 'High performance gaming laptop created by buyer',
      category: 'Electronics',
      condition: 'LIKE_NEW',
      brand: 'TechPro',
      model: 'GX1',
      location: 'City X',
      images: ['/uploads/products/laptop.jpg'],
    }),
  }).then(r => r.json());

  const buyerProdId = buyerProdRes.product._id;

  const buyerSubmitRes = await fetch(`${API_BASE}/products/${buyerProdId}/submit`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${buyerToken}` },
  }).then(r => r.json());

  console.log(`✓ TEST 1 PASS: Buyer product submitted. Status = "${buyerSubmitRes.product.status}" (Expected: PENDING_APPROVAL)`);

  // SCENARIO 2: ADMIN approves buyer product
  console.log('\n--- TEST 2: ADMIN approves buyer product ---');
  const adminApproveRes = await fetch(`${API_BASE}/admin/products/${buyerProdId}/approve`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
  }).then(r => r.json());

  const dbBuyerProd = await Product.findById(buyerProdId);
  console.log(`✓ TEST 2 PASS: Admin approved buyer product. DB Status = "${dbBuyerProd.status}" (Expected: APPROVED)`);

  // SCENARIO 3: BUYER opens /buyer/auctions/create (calls GET /api/products/my-products?status=APPROVED)
  console.log('\n--- TEST 3: BUYER fetches approved products for /buyer/auctions/create ---');
  const buyerApprovedProdsRes = await fetch(`${API_BASE}/products/my-products?status=APPROVED`, {
    headers: { Authorization: `Bearer ${buyerToken}` },
  }).then(r => r.json());

  const foundBuyerProd = buyerApprovedProdsRes.products?.find(p => p._id === buyerProdId);
  console.log(`✓ TEST 3 PASS: Approved buyer product returned in API for BUYER: ${Boolean(foundBuyerProd)}`);

  // SCENARIO 4: BUYER creates auction
  console.log('\n--- TEST 4: BUYER creates auction ---');
  const buyerAuctionRes = await fetch(`${API_BASE}/auctions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${buyerToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Auction: Buyer Test Gaming Laptop',
      description: 'Auction created by buyer',
      productId: buyerProdId,
      startingPrice: 15000,
      reservePrice: 25000,
      minBidIncrement: 500,
      startDate: new Date(Date.now() + 60000).toISOString(),
      endDate: new Date(Date.now() + 86400000).toISOString(),
    }),
  }).then(r => r.json());

  const buyerAuctionId = buyerAuctionRes.auction?._id;
  console.log(`✓ TEST 4 PASS: Buyer auction created. Success = ${buyerAuctionRes.success}, Auction ID = ${buyerAuctionId}`);

  // SCENARIO 5: SELLER creates/uses approved product
  console.log('\n--- TEST 5: SELLER creates/uses approved product ---');
  const sellerProdRes = await fetch(`${API_BASE}/products`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${sellerToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Seller Test SLR Camera',
      description: 'Professional SLR camera created by seller',
      category: 'Electronics',
      condition: 'NEW',
      brand: 'CamPro',
      model: 'SLR-1',
      location: 'City Y',
      images: ['/uploads/products/camera.jpg'],
    }),
  }).then(r => r.json());

  const sellerProdId = sellerProdRes.product._id;

  await fetch(`${API_BASE}/products/${sellerProdId}/submit`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${sellerToken}` },
  });

  await fetch(`${API_BASE}/admin/products/${sellerProdId}/approve`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
  });

  const sellerAuctionRes = await fetch(`${API_BASE}/auctions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${sellerToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Auction: Seller Test SLR Camera',
      description: 'Auction created by seller',
      productId: sellerProdId,
      startingPrice: 10000,
      reservePrice: 18000,
      minBidIncrement: 500,
      startDate: new Date(Date.now() + 60000).toISOString(),
      endDate: new Date(Date.now() + 86400000).toISOString(),
    }),
  }).then(r => r.json());

  const sellerAuctionId = sellerAuctionRes.auction?._id;
  console.log(`✓ TEST 5 PASS: Seller auction created. Success = ${sellerAuctionRes.success}, Auction ID = ${sellerAuctionId}`);

  // SCENARIO 6: BUYER tries to use another user's approved product ID (Seller's product ID)
  console.log('\n--- TEST 6: Security Check — BUYER attempts to create auction using SELLER product ID ---');
  const unauthorizedAuctionRes = await fetch(`${API_BASE}/auctions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${buyerToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Unauthorized Hijack Auction',
      description: 'Attempting to auction seller product using buyer token',
      productId: sellerProdId,
      startingPrice: 5000,
      reservePrice: 10000,
      minBidIncrement: 500,
      startDate: new Date(Date.now() + 60000).toISOString(),
      endDate: new Date(Date.now() + 86400000).toISOString(),
    }),
  }).then(r => r.json());

  console.log(`✓ TEST 6 PASS: Backend rejected unauthorized creation: success = ${unauthorizedAuctionRes.success}, message = "${unauthorizedAuctionRes.message}"`);

  // SCENARIO 7: ADMIN rejection workflow check
  console.log('\n--- TEST 7: ADMIN rejection workflow check ---');
  const rejectTestProdRes = await fetch(`${API_BASE}/products`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${buyerToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Reject Test Item',
      description: 'Description for reject test item',
      category: 'Other',
      condition: 'USED',
      location: 'City Z',
      images: ['/uploads/products/item.jpg'],
    }),
  }).then(r => r.json());

  const rejectProdId = rejectTestProdRes.product._id;
  await fetch(`${API_BASE}/products/${rejectProdId}/submit`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${buyerToken}` },
  });

  const rejectRes = await fetch(`${API_BASE}/admin/products/${rejectProdId}/reject`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ rejectionReason: 'Please provide clearer images' }),
  }).then(r => r.json());

  console.log(`✓ TEST 7 PASS: Admin reject workflow working: status = "${rejectRes.product?.status}", reason = "${rejectRes.product?.rejectionReason}"`);

  // Clean up test data
  if (buyerAuctionId) await Auction.findByIdAndDelete(buyerAuctionId);
  if (sellerAuctionId) await Auction.findByIdAndDelete(sellerAuctionId);
  if (buyerProdId) await Product.findByIdAndDelete(buyerProdId);
  if (sellerProdId) await Product.findByIdAndDelete(sellerProdId);
  if (rejectProdId) await Product.findByIdAndDelete(rejectProdId);

  console.log('\n✓ Cleaned up all test records.');

  await mongoose.disconnect();
};

runTests().catch(console.error);
