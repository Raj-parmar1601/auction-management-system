const path = require('path');
const backendDir = 'c:/Users/prutv/OneDrive/Desktop/auction-project/backend';
const mongoose = require(path.join(backendDir, 'node_modules/mongoose'));
const dotenv = require(path.join(backendDir, 'node_modules/dotenv'));

dotenv.config({ path: path.join(backendDir, '.env') });

const User = require(path.join(backendDir, 'models/User'));
const Product = require(path.join(backendDir, 'models/Product'));
const generateToken = require(path.join(backendDir, 'utils/generateToken'));

const API_BASE = 'http://localhost:5000/api';

const runTest = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auction_trust_platform';
  await mongoose.connect(mongoUri);

  const admin = await User.findOne({ role: 'ADMIN' });
  const seller = await User.findById('6aae1cfd3d91d8f96e65ab8a');

  const adminToken = generateToken(admin._id, admin.role);
  const sellerToken = generateToken(seller._id, seller.role);

  const prodId = '6aba8750aa501a74d4686558';

  console.log('--- STEP 1: Check initial status of product in DB ---');
  let prod = await Product.findById(prodId);
  console.log('Initial DB Status:', prod ? prod.status : 'NOT FOUND');

  console.log('\n--- STEP 2: Fetch seller listings before approval ---');
  let sellerRes = await fetch(`${API_BASE}/products/my-products`, {
    headers: { Authorization: `Bearer ${sellerToken}` }
  }).then(r => r.json());
  const foundBefore = sellerRes.products?.find(p => p._id.toString() === prodId);
  console.log('Seller MyProducts before approval:', foundBefore ? { title: foundBefore.title, status: foundBefore.status } : 'Not found');

  console.log('\n--- STEP 3: Admin approves product ---');
  let approveRes = await fetch(`${API_BASE}/admin/products/${prodId}/approve`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' }
  }).then(r => r.json());
  console.log('Admin Approve API Response:', approveRes);

  console.log('\n--- STEP 4: Check DB status after approval ---');
  prod = await Product.findById(prodId);
  console.log('DB Status after approval:', prod ? prod.status : 'NOT FOUND');

  console.log('\n--- STEP 5: Fetch seller listings after approval (All Listings) ---');
  sellerRes = await fetch(`${API_BASE}/products/my-products`, {
    headers: { Authorization: `Bearer ${sellerToken}` }
  }).then(r => r.json());
  const foundAfterAll = sellerRes.products?.find(p => p._id.toString() === prodId);
  console.log('Seller MyProducts (All) after approval:', foundAfterAll ? { title: foundAfterAll.title, status: foundAfterAll.status } : 'Not found');

  console.log('\n--- STEP 6: Fetch seller listings after approval (APPROVED filter) ---');
  let sellerAppRes = await fetch(`${API_BASE}/products/my-products?status=APPROVED`, {
    headers: { Authorization: `Bearer ${sellerToken}` }
  }).then(r => r.json());
  const foundAfterApp = sellerAppRes.products?.find(p => p._id.toString() === prodId);
  console.log('Seller MyProducts (APPROVED tab) after approval:', foundAfterApp ? { title: foundAfterApp.title, status: foundAfterApp.status } : 'Not found');

  console.log('\n--- STEP 7: Fetch seller listings after approval (PENDING_APPROVAL filter) ---');
  let sellerPendRes = await fetch(`${API_BASE}/products/my-products?status=PENDING_APPROVAL`, {
    headers: { Authorization: `Bearer ${sellerToken}` }
  }).then(r => r.json());
  const foundAfterPend = sellerPendRes.products?.find(p => p._id.toString() === prodId);
  console.log('Seller MyProducts (PENDING_APPROVAL tab) after approval:', foundAfterPend ? { title: foundAfterPend.title, status: foundAfterPend.status } : 'Not found');

  await mongoose.disconnect();
};

runTest().catch(console.error);
