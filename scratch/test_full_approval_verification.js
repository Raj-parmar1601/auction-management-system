const path = require('path');
const backendDir = 'c:/Users/prutv/OneDrive/Desktop/auction-project/backend';
const mongoose = require(path.join(backendDir, 'node_modules/mongoose'));
const dotenv = require(path.join(backendDir, 'node_modules/dotenv'));

dotenv.config({ path: path.join(backendDir, '.env') });

const User = require(path.join(backendDir, 'models/User'));
const Product = require(path.join(backendDir, 'models/Product'));
const generateToken = require(path.join(backendDir, 'utils/generateToken'));

const API_BASE = 'http://localhost:5000/api';

const runVerification = async () => {
  console.log('=== FULL VERIFICATION OF PRODUCT APPROVAL & SYNC ===\n');

  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auction_trust_platform';
  await mongoose.connect(mongoUri);

  const admin = await User.findOne({ role: 'ADMIN' });
  const seller = await User.findOne({ role: 'SELLER' });

  if (!admin || !seller) {
    console.error('Admin or Seller not found in DB!');
    process.exit(1);
  }

  const adminToken = generateToken(admin._id, admin.role);
  const sellerToken = generateToken(seller._id, seller.role);

  // 1. Create a fresh test product for Seller
  console.log('1. Creating test product as Seller...');
  const createRes = await fetch(`${API_BASE}/products`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${sellerToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title: 'Sync Test Smart Watch',
      description: 'Comprehensive approval sync test description for smart watch',
      category: 'Electronics',
      condition: 'NEW',
      brand: 'TestBrand',
      model: 'V1',
      location: 'Test Lab',
      images: ['/uploads/products/test-watch.jpg'],
    }),
  }).then(r => r.json());

  if (!createRes.success) {
    console.error('Failed to create test product:', createRes);
    process.exit(1);
  }

  const testProdId = createRes.product._id;
  console.log(`✓ Product created (ID: ${testProdId}), Initial Status: ${createRes.product.status} (Expected: DRAFT)`);

  // 2. Submit product for review
  console.log('\n2. Submitting product for review as Seller...');
  const submitRes = await fetch(`${API_BASE}/products/${testProdId}/submit`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${sellerToken}` },
  }).then(r => r.json());

  console.log(`✓ Submitted for approval. Status: ${submitRes.product.status} (Expected: PENDING_APPROVAL)`);

  // 3. Verify Seller MyProducts API returns PENDING_APPROVAL under Pending Review filter
  console.log('\n3. Verifying Seller MyProducts API before approval...');
  const sellerPendingList = await fetch(`${API_BASE}/products/my-products?status=PENDING_APPROVAL`, {
    headers: { Authorization: `Bearer ${sellerToken}` },
  }).then(r => r.json());

  const foundInPendingBefore = sellerPendingList.products.find(p => p._id === testProdId);
  console.log(`✓ Seller MyProducts (Pending Review tab): Found = ${Boolean(foundInPendingBefore)}, Status = ${foundInPendingBefore?.status}`);

  // 4. Admin approves product
  console.log('\n4. Admin approving product...');
  const approveRes = await fetch(`${API_BASE}/admin/products/${testProdId}/approve`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
  }).then(r => r.json());

  console.log(`✓ Admin approve API response: success=${approveRes.success}, status=${approveRes.product?.status}`);

  // 5. Verify MongoDB document status directly
  const dbProd = await Product.findById(testProdId);
  console.log(`✓ MongoDB Canonical Status: ${dbProd.status} (Expected: APPROVED)`);

  // 6. Verify Seller MyProducts API after approval (All Listings)
  console.log('\n6. Verifying Seller MyProducts API (All Listings) after approval...');
  const sellerAllListAfter = await fetch(`${API_BASE}/products/my-products`, {
    headers: { Authorization: `Bearer ${sellerToken}` },
  }).then(r => r.json());

  const foundInAllAfter = sellerAllListAfter.products.find(p => p._id === testProdId);
  console.log(`✓ Seller MyProducts (All Listings): Status = ${foundInAllAfter?.status} (Expected: APPROVED)`);

  // 7. Verify Seller MyProducts API after approval (APPROVED filter tab)
  console.log('\n7. Verifying Seller MyProducts API (APPROVED tab) after approval...');
  const sellerApprovedListAfter = await fetch(`${API_BASE}/products/my-products?status=APPROVED`, {
    headers: { Authorization: `Bearer ${sellerToken}` },
  }).then(r => r.json());

  const foundInApprovedAfter = sellerApprovedListAfter.products.find(p => p._id === testProdId);
  console.log(`✓ Seller MyProducts (Approved tab): Found = ${Boolean(foundInApprovedAfter)}, Status = ${foundInApprovedAfter?.status}`);

  // 8. Verify Seller MyProducts API after approval (PENDING_APPROVAL filter tab)
  console.log('\n8. Verifying Seller MyProducts API (PENDING_APPROVAL tab) after approval...');
  const sellerPendingListAfter = await fetch(`${API_BASE}/products/my-products?status=PENDING_APPROVAL`, {
    headers: { Authorization: `Bearer ${sellerToken}` },
  }).then(r => r.json());

  const foundInPendingAfter = sellerPendingListAfter.products.find(p => p._id === testProdId);
  console.log(`✓ Seller MyProducts (Pending Review tab): Found = ${Boolean(foundInPendingAfter)} (Expected: false)`);

  // 9. Verify Public Marketplace API
  console.log('\n9. Verifying Public Marketplace API...');
  const publicList = await fetch(`${API_BASE}/products`).then(r => r.json());
  const foundInPublic = publicList.products.find(p => p._id === testProdId);
  console.log(`✓ Public Marketplace API: Found = ${Boolean(foundInPublic)}, Status = ${foundInPublic?.status}`);

  // Clean up test product
  await Product.findByIdAndDelete(testProdId);
  console.log('\n✓ Cleaned up test product.');

  await mongoose.disconnect();
};

runVerification().catch(console.error);
