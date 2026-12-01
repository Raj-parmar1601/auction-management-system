const path = require('path');
const backendDir = 'c:/Users/prutv/OneDrive/Desktop/auction-project/backend';
const mongoose = require(path.join(backendDir, 'node_modules/mongoose'));
const dotenv = require(path.join(backendDir, 'node_modules/dotenv'));
const jwt = require(path.join(backendDir, 'node_modules/jsonwebtoken'));

dotenv.config({ path: path.join(backendDir, '.env') });

const User = require(path.join(backendDir, 'models/User'));

const API_BASE = 'http://localhost:5000/api';

const runTests = async () => {
  console.log('=== PHASE 2 COMPREHENSIVE AUTH & SECURITY TESTS ===\n');
  let passed = 0;
  let failed = 0;

  const assert = (condition, title, details = '') => {
    if (condition) {
      console.log(`✅ PASS: ${title}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${title} ${details ? `(${details})` : ''}`);
      failed++;
    }
  };

  // Connect to DB to check and clean test data
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auction_trust_platform';
  await mongoose.connect(mongoUri);

  // Clean test accounts if present
  await User.deleteMany({ email: { $in: ['testbuyer@example.com', 'testseller@example.com', 'testblocked@example.com'] } });

  try {
    // 1. Buyer Registration
    const buyerRegRes = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Buyer',
        email: 'testbuyer@example.com',
        password: 'Password123',
        phone: '+1 555-0101',
        role: 'BUYER',
      }),
    });
    const buyerReg = await buyerRegRes.json();
    assert(buyerRegRes.status === 201 && buyerReg.success, 'Buyer Registration (HTTP 201)');
    assert(buyerReg.user?.role === 'BUYER', 'Buyer role correctly assigned');
    assert(buyerReg.user?.trustScore === 50, 'Buyer initial trust score is 50');
    assert(!buyerReg.user?.password, 'Password omitted from registration response');
    assert(typeof buyerReg.token === 'string', 'JWT token issued on registration');

    const buyerToken = buyerReg.token;

    // 2. Seller Registration
    const sellerRegRes = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Seller',
        email: 'testseller@example.com',
        password: 'Password123',
        role: 'SELLER',
      }),
    });
    const sellerReg = await sellerRegRes.json();
    assert(sellerRegRes.status === 201 && sellerReg.user?.role === 'SELLER', 'Seller Registration (HTTP 201)');

    // 3. Admin Registration Rejection Attempt
    const adminRegRes = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Fake Admin',
        email: 'fakeadmin@example.com',
        password: 'Password123',
        role: 'ADMIN',
      }),
    });
    const adminReg = await adminRegRes.json();
    assert(adminRegRes.status === 400 && !adminReg.success, 'Admin Registration Attempt is Blocked (HTTP 400)');

    // 4. Duplicate Email Rejection
    const dupRes = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Duplicate User',
        email: 'testbuyer@example.com',
        password: 'Password123',
        role: 'BUYER',
      }),
    });
    assert(dupRes.status === 400, 'Duplicate Email Registration Rejected (HTTP 400)');

    // 5. Short Password Rejection (<6 chars)
    const shortPassRes = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Short Pass User',
        email: 'shortpass@example.com',
        password: '123',
        role: 'BUYER',
      }),
    });
    assert(shortPassRes.status === 400, 'Short Password Rejected (HTTP 400)');

    // 6. Login Tests
    const loginSuccessRes = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'testbuyer@example.com',
        password: 'Password123',
      }),
    });
    const loginSuccess = await loginSuccessRes.json();
    assert(loginSuccessRes.status === 200 && loginSuccess.success, 'Valid Buyer Login (HTTP 200)');
    assert(!loginSuccess.user?.password, 'Password omitted from login response');

    // 7. Wrong Password Login
    const wrongPassRes = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'testbuyer@example.com',
        password: 'WrongPassword!',
      }),
    });
    assert(wrongPassRes.status === 401, 'Wrong Password Login Rejected (HTTP 401)');

    // 8. Seeded Admin Login
    const adminLoginRes = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: process.env.ADMIN_EMAIL || 'admin@auction.com',
        password: process.env.ADMIN_PASSWORD || 'Admin@12345',
      }),
    });
    const adminLogin = await adminLoginRes.json();
    assert(adminLoginRes.status === 200 && adminLogin.user?.role === 'ADMIN', 'Seeded Admin Login (HTTP 200 & role ADMIN)');
    assert(adminLogin.user?.trustScore === 100, 'Admin trust score is 100');

    // 9. Protected Route GET /api/auth/me
    const meRes = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    const meData = await meRes.json();
    assert(meRes.status === 200 && meData.user?.email === 'testbuyer@example.com', 'GET /api/auth/me with Bearer token (HTTP 200)');

    // 10. Missing Token on Protected Route
    const noTokenRes = await fetch(`${API_BASE}/auth/me`);
    assert(noTokenRes.status === 401, 'Missing Bearer token rejected (HTTP 401)');

    // 11. Profile Update (Permitted Fields)
    const updateProfileRes = await fetch(`${API_BASE}/users/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${buyerToken}`,
      },
      body: JSON.stringify({
        name: 'Updated Buyer Name',
        phone: '+1 555-9999',
      }),
    });
    const updateData = await updateProfileRes.json();
    assert(updateProfileRes.status === 200 && updateData.user?.name === 'Updated Buyer Name', 'Update Profile allowed fields (HTTP 200)');

    // 12. Security Test: Attempt to tamper with protected fields (role, trustScore)
    const tamperRes = await fetch(`${API_BASE}/users/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${buyerToken}`,
      },
      body: JSON.stringify({
        role: 'ADMIN',
        trustScore: 100,
        isVerified: true,
      }),
    });
    const tamperData = await tamperRes.json();
    assert(tamperData.user?.role === 'BUYER', 'Protected field role is not tampered (stays BUYER)');
    assert(tamperData.user?.trustScore === 50, 'Protected field trustScore is not tampered (stays 50)');
    assert(tamperData.user?.isVerified === false, 'Protected field isVerified is not tampered (stays false)');

    // 13. Blocked User Protection
    const blockedUser = await User.create({
      name: 'Blocked User',
      email: 'testblocked@example.com',
      password: 'Password123',
      role: 'BUYER',
      isBlocked: true,
    });
    const blockedToken = jwt_sign(blockedUser._id, 'BUYER');

    const blockedLoginRes = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'testblocked@example.com',
        password: 'Password123',
      }),
    });
    assert(blockedLoginRes.status === 403, 'Blocked User Login Rejected (HTTP 403)');

    const blockedAccessRes = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${blockedToken}` },
    });
    assert(blockedAccessRes.status === 403, 'Blocked User Bearer Access Rejected (HTTP 403)');

  } catch (error) {
    console.error('Test execution error:', error);
    failed++;
  } finally {
    await mongoose.connection.close();
  }

  console.log(`\n========================================`);
  console.log(`TEST SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log(`========================================\n`);

  process.exit(failed > 0 ? 1 : 0);
};

function jwt_sign(userId, role) {
  return jwt.sign({ userId, role }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

runTests();
