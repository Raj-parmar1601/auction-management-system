const path = require('path');
const backendDir = 'c:/Users/prutv/OneDrive/Desktop/auction-project/backend';
const mongoose = require(path.join(backendDir, 'node_modules/mongoose'));
const dotenv = require(path.join(backendDir, 'node_modules/dotenv'));
const jwt = require(path.join(backendDir, 'node_modules/jsonwebtoken'));

dotenv.config({ path: path.join(backendDir, '.env') });

const User = require(path.join(backendDir, 'models/User'));
const Product = require(path.join(backendDir, 'models/Product'));

const API_BASE = 'http://localhost:5000/api';

const runTests = async () => {
  console.log('=== PHASE 3 PRODUCT MANAGEMENT INTEGRATION & SECURITY TESTS ===\n');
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

  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auction_trust_platform';
  await mongoose.connect(mongoUri);

  try {
    // 0. Clean & setup test users
    await User.deleteMany({
      email: { $in: ['seller1@test.com', 'seller2@test.com', 'buyer1@test.com'] },
    });
    await Product.deleteMany({ title: /Test Product/i });

    const seller1 = await User.create({
      name: 'Seller One',
      email: 'seller1@test.com',
      password: 'Password123',
      role: 'SELLER',
      trustScore: 75,
      isVerified: true,
    });
    const seller2 = await User.create({
      name: 'Seller Two',
      email: 'seller2@test.com',
      password: 'Password123',
      role: 'SELLER',
      trustScore: 60,
    });
    const buyer1 = await User.create({
      name: 'Buyer One',
      email: 'buyer1@test.com',
      password: 'Password123',
      role: 'BUYER',
    });

    let admin = await User.findOne({ role: 'ADMIN' });
    if (!admin) {
      admin = await User.create({
        name: 'System Admin',
        email: 'admin@auction.com',
        password: 'Admin@12345',
        role: 'ADMIN',
        trustScore: 100,
        isVerified: true,
      });
    }

    const tokenSeller1 = jwt.sign({ userId: seller1._id, role: 'SELLER' }, process.env.JWT_SECRET);
    const tokenSeller2 = jwt.sign({ userId: seller2._id, role: 'SELLER' }, process.env.JWT_SECRET);
    const tokenBuyer = jwt.sign({ userId: buyer1._id, role: 'BUYER' }, process.env.JWT_SECRET);
    const tokenAdmin = jwt.sign({ userId: admin._id, role: 'ADMIN' }, process.env.JWT_SECRET);

    // 1. Seller Creates Product Draft
    const createRes = await fetch(`${API_BASE}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSeller1}`,
      },
      body: JSON.stringify({
        title: 'Test Product - PlayStation 5 Console',
        description: 'Brand new in box with controller and cables included.',
        category: 'Electronics',
        subCategory: 'Gaming',
        condition: 'NEW',
        brand: 'Sony',
        model: 'CFI-1215A',
        year: 2023,
        location: 'Ahmedabad, Gujarat',
        images: ['/uploads/products/test-ps5.jpg'],
      }),
    });
    const createData = await createRes.json();
    assert(createRes.status === 201 && createData.success, 'Seller creates product draft (HTTP 201)');
    assert(createData.product?.status === 'DRAFT', 'Created product initial status is DRAFT');
    assert(createData.product?.seller.toString() === seller1._id.toString(), 'Server assigns authenticated seller ID');

    const productId = createData.product._id;

    // 2. Reject Create Product without Auth
    const noAuthCreate = await fetch(`${API_BASE}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Unauthorized item' }),
    });
    assert(noAuthCreate.status === 401, 'Unauthenticated product creation rejected (HTTP 401)');

    // 3. Reject Create Product as Buyer
    const buyerCreate = await fetch(`${API_BASE}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer}`,
      },
      body: JSON.stringify({
        title: 'Buyer trying to sell',
        description: 'Should be blocked by role middleware',
        category: 'Electronics',
        condition: 'NEW',
        location: 'City',
        images: ['/test.jpg'],
      }),
    });
    assert(buyerCreate.status === 403, 'Buyer product creation rejected (HTTP 403 Access denied)');

    // 4. Reject Invalid Category
    const invalidCatRes = await fetch(`${API_BASE}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSeller1}`,
      },
      body: JSON.stringify({
        title: 'Invalid Category Item',
        description: 'Testing category validation rejection',
        category: 'NonExistentCategory',
        condition: 'GOOD',
        location: 'City',
        images: ['/test.jpg'],
      }),
    });
    assert(invalidCatRes.status === 400, 'Invalid category rejected (HTTP 400)');

    // 5. Get Seller's Own Products
    const myProductsRes = await fetch(`${API_BASE}/products/my-products`, {
      headers: { Authorization: `Bearer ${tokenSeller1}` },
    });
    const myProductsData = await myProductsRes.json();
    assert(myProductsRes.status === 200 && myProductsData.products.length >= 1, 'Seller gets own products (HTTP 200)');

    // 6. Cross-Seller Permission Check (Seller 2 tries to update Seller 1's product)
    const crossUpdateRes = await fetch(`${API_BASE}/products/${productId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSeller2}`,
      },
      body: JSON.stringify({ title: 'Tampered by Seller 2' }),
    });
    assert(crossUpdateRes.status === 403, 'Cross-seller product update blocked (HTTP 403)');

    // 7. Seller Submits Product for Approval
    const submitRes = await fetch(`${API_BASE}/products/${productId}/submit`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSeller1}` },
    });
    const submitData = await submitRes.json();
    assert(submitRes.status === 200 && submitData.product?.status === 'PENDING_APPROVAL', 'Seller submits product (status becomes PENDING_APPROVAL)');

    // 8. Admin Gets Pending Products
    const adminPendingRes = await fetch(`${API_BASE}/admin/products?status=PENDING_APPROVAL`, {
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    const adminPendingData = await adminPendingRes.json();
    assert(adminPendingRes.status === 200 && adminPendingData.products.some((p) => p._id === productId), 'Admin views pending product queue');

    // 9. Admin Rejects Product (Without reason -> 400, With reason -> 200)
    const rejectNoReasonRes = await fetch(`${API_BASE}/admin/products/${productId}/reject`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenAdmin}`,
      },
      body: JSON.stringify({ rejectionReason: 'bad' }), // < 5 chars
    });
    assert(rejectNoReasonRes.status === 400, 'Rejection without sufficient reason rejected (HTTP 400)');

    const rejectWithReasonRes = await fetch(`${API_BASE}/admin/products/${productId}/reject`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenAdmin}`,
      },
      body: JSON.stringify({ rejectionReason: 'Please provide clearer serial number photos.' }),
    });
    const rejectData = await rejectWithReasonRes.json();
    assert(rejectWithReasonRes.status === 200 && rejectData.product?.status === 'REJECTED', 'Admin rejects product with reason (status REJECTED)');
    assert(rejectData.product?.rejectionReason === 'Please provide clearer serial number photos.', 'Rejection reason stored correctly');

    // 10. Seller Resubmits Product after fixing
    const resubmitRes = await fetch(`${API_BASE}/products/${productId}/submit`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSeller1}` },
    });
    const resubmitData = await resubmitRes.json();
    assert(resubmitRes.status === 200 && resubmitData.product?.status === 'PENDING_APPROVAL', 'Seller resubmits rejected product (status returns to PENDING_APPROVAL)');

    // 11. Admin Approves Product
    const approveRes = await fetch(`${API_BASE}/admin/products/${productId}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    const approveData = await approveRes.json();
    assert(approveRes.status === 200 && approveData.product?.status === 'APPROVED', 'Admin approves product (status APPROVED)');

    // 12. Buyer Marketplace Visibility
    const buyerMarketRes = await fetch(`${API_BASE}/products?search=PlayStation`);
    const buyerMarketData = await buyerMarketRes.json();
    assert(buyerMarketRes.status === 200 && buyerMarketData.products.some((p) => p._id === productId), 'Approved product is visible in Buyer marketplace');

    // 13. Buyer Views Approved Product Details (populates seller trust score)
    const buyerViewRes = await fetch(`${API_BASE}/products/${productId}`);
    const buyerViewData = await buyerViewRes.json();
    assert(buyerViewRes.status === 200 && buyerViewData.product?.title.includes('PlayStation'), 'Buyer views approved product details');
    assert(buyerViewData.product?.seller?.trustScore === 75, 'Buyer sees Seller trust score (75/100)');
    assert(!buyerViewData.product?.seller?.password, 'Seller password redacted from public view');
    assert(!buyerViewData.product?.seller?.email, 'Seller private email redacted from public view');

    // 14. Buyer Cannot View Unapproved / Draft Product
    const draftItem = await Product.create({
      title: 'Secret Draft Item',
      description: 'Not yet approved item description',
      category: 'Electronics',
      condition: 'NEW',
      location: 'City',
      images: ['/draft.jpg'],
      seller: seller1._id,
      status: 'DRAFT',
    });
    const buyerDraftView = await fetch(`${API_BASE}/products/${draftItem._id}`, {
      headers: { Authorization: `Bearer ${tokenBuyer}` },
    });
    assert(buyerDraftView.status === 404, 'Buyer blocked from viewing DRAFT product (HTTP 404)');

    // 15. Security: Seller Edit on APPROVED Product Automatically Reverts to PENDING_APPROVAL
    const editApprovedRes = await fetch(`${API_BASE}/products/${productId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSeller1}`,
      },
      body: JSON.stringify({
        title: 'Test Product - PlayStation 5 Console (Modified Edition)',
      }),
    });
    const editApprovedData = await editApprovedRes.json();
    assert(editApprovedRes.status === 200 && editApprovedData.product?.status === 'PENDING_APPROVAL', 'Editing APPROVED product resets status to PENDING_APPROVAL for re-review');

    // Clean up
    await Product.deleteMany({ title: /Test Product|Secret Draft/i });
    await User.deleteMany({ email: { $in: ['seller1@test.com', 'seller2@test.com', 'buyer1@test.com'] } });

  } catch (error) {
    console.error('Test execution error:', error);
    failed++;
  } finally {
    await mongoose.connection.close();
  }

  console.log(`\n========================================`);
  console.log(`PHASE 3 TEST SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log(`========================================\n`);

  process.exit(failed > 0 ? 1 : 0);
};

runTests();
