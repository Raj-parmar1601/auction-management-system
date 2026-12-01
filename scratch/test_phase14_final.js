/**
 * Phase 14 — Final Production End-to-End Verification & Smoke Test Suite
 * AuctionTrust Platform
 */

const BASE_URL = 'http://localhost:5000/api';

let passed = 0;
let failed = 0;

function assert(condition, message, details = '') {
  if (condition) {
    console.log(`✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`❌ FAIL: ${message} ${details ? `(${details})` : ''}`);
    failed++;
  }
}

async function runPhase14FinalTests() {
  console.log('========================================================');
  console.log('PHASE 14 — FINAL PRODUCTION E2E & SMOKE TEST SUITE');
  console.log('========================================================\n');

  try {
    const rand = Math.floor(Math.random() * 1000000);

    // -------------------------------------------------------------
    // SECTION 1: AUTHENTICATION & SECURITY SMOKE TESTS
    // -------------------------------------------------------------
    console.log('--- SECTION 1: AUTHENTICATION & SECURITY SMOKE TESTS ---');

    // 1. Seller Registration
    const sellerRegRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Final Seller ${rand}`,
        email: `final_seller_${rand}@example.com`,
        password: 'Password123!',
        role: 'SELLER',
        phone: '9876543210',
        address: '100 Cyber City, Bangalore, KA, India',
      }),
    });
    const sellerRegData = await sellerRegRes.json();
    assert(sellerRegRes.status === 201, 'Seller Registration succeeded (HTTP 201)');
    assert(sellerRegData.user?.role === 'SELLER', 'Seller role assigned correctly');
    assert(sellerRegData.user?.password === undefined, 'Password omitted from registration response');
    const tokenSeller = sellerRegData.token;
    const sellerId = sellerRegData.user?.id || sellerRegData.user?._id;

    // 2. Buyer 1 Registration
    const buyer1RegRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Final Buyer One ${rand}`,
        email: `final_buyer1_${rand}@example.com`,
        password: 'Password123!',
        role: 'BUYER',
        phone: '9876543211',
        address: '200 Tech Boulevard, Bangalore, KA, India',
      }),
    });
    const buyer1RegData = await buyer1RegRes.json();
    assert(buyer1RegRes.status === 201, 'Buyer 1 Registration succeeded (HTTP 201)');
    const tokenBuyer1 = buyer1RegData.token;
    const buyer1Id = buyer1RegData.user?.id || buyer1RegData.user?._id;

    // 3. Buyer 2 Registration
    const buyer2RegRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Final Buyer Two ${rand}`,
        email: `final_buyer2_${rand}@example.com`,
        password: 'Password123!',
        role: 'BUYER',
        phone: '9876543212',
        address: '300 Innovation Ave, Hyderabad, TS, India',
      }),
    });
    const buyer2RegData = await buyer2RegRes.json();
    assert(buyer2RegRes.status === 201, 'Buyer 2 Registration succeeded (HTTP 201)');
    const tokenBuyer2 = buyer2RegData.token;
    const buyer2Id = buyer2RegData.user?.id || buyer2RegData.user?._id;

    // 4. Admin Login
    const adminLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@auction.com',
        password: 'Admin@12345',
      }),
    });
    const adminLoginData = await adminLoginRes.json();
    assert(adminLoginRes.status === 200, 'Admin login succeeded (HTTP 200)');
    assert(adminLoginData.user?.role === 'ADMIN', 'Admin role verified');
    assert(adminLoginData.user?.password === undefined, 'Password omitted from login response');
    const tokenAdmin = adminLoginData.token;

    // -------------------------------------------------------------
    // SECTION 2: COMPLETE END-TO-END AUCTION WORKFLOW
    // -------------------------------------------------------------
    console.log('\n--- SECTION 2: COMPLETE END-TO-END AUCTION WORKFLOW ---');

    // Step A: Seller Creates Product
    const prodCreateRes = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSeller}`,
      },
      body: JSON.stringify({
        title: `Enterprise Server Chassis ${rand}`,
        description: '4U Rackmount high-performance compute chassis with dual hot-swap PSUs.',
        category: 'Electronics',
        subCategory: 'Servers',
        condition: 'NEW',
        location: 'Hyderabad, India',
        images: ['/uploads/products/chassis.jpg'],
      }),
    });
    const prodCreateData = await prodCreateRes.json();
    assert(prodCreateRes.status === 201, 'Seller created product draft (HTTP 201)');
    const productId = prodCreateData.product?._id;
    assert(prodCreateData.product?.status === 'DRAFT', 'Initial product status is DRAFT');

    // Step B: Seller Submits Product for Admin Approval
    const submitProdRes = await fetch(`${BASE_URL}/products/${productId}/submit`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSeller}` },
    });
    const submitProdData = await submitProdRes.json();
    assert(submitProdRes.status === 200, 'Product submitted for review (HTTP 200)');
    assert(submitProdData.product?.status === 'PENDING_APPROVAL', 'Status is PENDING_APPROVAL');

    // Step C: Admin Approves Product
    const approveProdRes = await fetch(`${BASE_URL}/admin/products/${productId}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    const approveProdData = await approveProdRes.json();
    assert(approveProdRes.status === 200, 'Admin approved product (HTTP 200)');
    assert(approveProdData.product?.status === 'APPROVED', 'Product status transitioned to APPROVED');

    // Step D: Seller Creates Auction
    const now = Date.now();
    const createAucRes = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSeller}`,
      },
      body: JSON.stringify({
        productId: productId,
        title: `Enterprise Server Chassis Auction ${rand}`,
        description: 'Auction for verified 4U enterprise compute chassis.',
        startingPrice: 50000,
        bidIncrement: 2500,
        reservePrice: 55000,
        startDate: new Date(now - 10000).toISOString(), // started 10s ago
        endDate: new Date(now + 3600 * 24 * 1000).toISOString(),
      }),
    });
    const createAucData = await createAucRes.json();
    assert(createAucRes.status === 201, 'Seller created auction draft (HTTP 201)');
    const auctionId = createAucData.auction?._id;

    // Step E: Seller Publishes Auction
    const publishAucRes = await fetch(`${BASE_URL}/auctions/${auctionId}/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSeller}` },
    });
    const publishAucData = await publishAucRes.json();
    assert(publishAucRes.status === 200, 'Seller published auction (HTTP 200)');
    assert(publishAucData.auction?.isPublished === true, 'Auction is published');
    assert(publishAucData.auction?.status === 'LIVE', 'Auction status is LIVE');

    // Step F: Buyer 1 Places Opening Bid (₹50,000)
    const bid1Res = await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer1}`,
      },
      body: JSON.stringify({
        auctionId: auctionId,
        amount: 50000,
      }),
    });
    const bid1Data = await bid1Res.json();
    assert(bid1Res.status === 201, 'Buyer 1 placed opening bid of ₹50,000 (HTTP 201)');
    assert(bid1Data.bid?.status === 'WINNING', 'Buyer 1 bid status is WINNING');

    // Step G: Buyer 2 Places Higher Bid (₹60,000, exceeds reserve)
    const bid2Res = await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer2}`,
      },
      body: JSON.stringify({
        auctionId: auctionId,
        amount: 60000,
      }),
    });
    const bid2Data = await bid2Res.json();
    assert(bid2Res.status === 201, 'Buyer 2 placed higher bid of ₹60,000 (HTTP 201)');
    assert(bid2Data.bid?.status === 'WINNING', 'Buyer 2 bid status is WINNING');
    const winningBidId = bid2Data.bid?._id;

    // Step H: Verify Buyer 1 Received OUTBID Notification
    const b1NotifRes = await fetch(`${BASE_URL}/notifications`, {
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    const b1NotifData = await b1NotifRes.json();
    assert(
      b1NotifData.notifications?.some((n) => n.type === 'OUTBID' || n.title.includes('Outbid')),
      'Buyer 1 received OUTBID notification'
    );

    // Step I: End Auction & Mark Winner as WON
    const mongoose = require('../backend/node_modules/mongoose');
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect('mongodb://127.0.0.1:27017/auction_trust_platform');
    }
    const AuctionModel = require('../backend/models/Auction');
    const BidModel = require('../backend/models/Bid');

    await AuctionModel.findByIdAndUpdate(auctionId, {
      endDate: new Date(now - 5000),
      status: 'ENDED',
    });
    await BidModel.findByIdAndUpdate(winningBidId, { status: 'WON' });

    // Step J: Admin Generates Deal Record (Transaction)
    const createTrxRes = await fetch(`${BASE_URL}/admin/transactions/from-auction/${auctionId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    const createTrxData = await createTrxRes.json();
    assert(createTrxRes.status === 201, 'Admin generated Deal Record (HTTP 201)');
    const transaction = createTrxData.transaction;
    const transactionId = transaction?._id;
    assert(transaction?.transactionId?.startsWith('TRX-'), 'Deal Record ID format matches TRX-YEAR-SUFFIX');
    assert(transaction?.amount === 60000, 'Deal amount strictly matches final winning bid (₹60,000)');
    assert(transaction?.buyerSnapshot?.name === `Final Buyer Two ${rand}`, 'Buyer snapshot captured accurately');
    assert(transaction?.sellerSnapshot?.name === `Final Seller ${rand}`, 'Seller snapshot captured accurately');

    // Step K: Buyer Confirms Deal Record
    const confirmTrxRes = await fetch(`${BASE_URL}/transactions/${transactionId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer2}`,
      },
      body: JSON.stringify({ transactionStatus: 'CONFIRMED' }),
    });
    assert(confirmTrxRes.status === 200, 'Buyer confirmed deal record (HTTP 200)');

    // Step L: Seller Completes Deal Record
    const completeTrxRes = await fetch(`${BASE_URL}/transactions/${transactionId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSeller}`,
      },
      body: JSON.stringify({ transactionStatus: 'COMPLETED' }),
    });
    assert(completeTrxRes.status === 200, 'Seller marked deal record COMPLETED (HTTP 200)');

    // Step M: Verify Trust Score Updates (+5 for both participants)
    const sProfileRes = await fetch(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${tokenSeller}` },
    });
    const sProfile = (await sProfileRes.json()).user;
    assert(sProfile.trustScore === 55, 'Seller trust score incremented from 50 to 55 (+5)');
    assert(sProfile.successfulDeals === 1, 'Seller successfulDeals count is 1');

    const bProfileRes = await fetch(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${tokenBuyer2}` },
    });
    const bProfile = (await bProfileRes.json()).user;
    assert(bProfile.trustScore === 55, 'Buyer 2 trust score incremented from 50 to 55 (+5)');
    assert(bProfile.successfulDeals === 1, 'Buyer 2 successfulDeals count is 1');

    // Step N: Buyer Reviews Seller (5 Stars)
    const bReviewRes = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer2}`,
      },
      body: JSON.stringify({
        transactionId: transactionId,
        rating: 5,
        comment: 'Outstanding enterprise equipment in mint condition. Fast handover!',
      }),
    });
    assert(bReviewRes.status === 201, 'Buyer submitted 5-star review for seller (HTTP 201)');

    // Step O: Seller Reviews Buyer (5 Stars)
    const sReviewRes = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSeller}`,
      },
      body: JSON.stringify({
        transactionId: transactionId,
        rating: 5,
        comment: 'Prompt communication and smooth deal fulfillment.',
      }),
    });
    assert(sReviewRes.status === 201, 'Seller submitted 5-star review for buyer (HTTP 201)');

    // -------------------------------------------------------------
    // SECTION 3: ROLE & SECURITY RESTRICTIONS (PART 26)
    // -------------------------------------------------------------
    console.log('\n--- SECTION 3: UNAUTHORIZED OPERATIONS SECURITY TESTS ---');

    // Buyer attempting Admin Analytics (403)
    const bAnalyticsRes = await fetch(`${BASE_URL}/admin/analytics/overview`, {
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    assert(bAnalyticsRes.status === 403, 'Buyer forbidden from Admin Analytics (HTTP 403)');

    // Buyer attempting Admin Audit Logs (403)
    const bAuditRes = await fetch(`${BASE_URL}/admin/audit-logs`, {
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    assert(bAuditRes.status === 403, 'Buyer forbidden from Admin Audit Logs (HTTP 403)');

    // Seller attempting Admin Analytics (403)
    const sAnalyticsRes = await fetch(`${BASE_URL}/admin/analytics/overview`, {
      headers: { Authorization: `Bearer ${tokenSeller}` },
    });
    assert(sAnalyticsRes.status === 403, 'Seller forbidden from Admin Analytics (HTTP 403)');

    // Seller attempting Admin Audit Logs (403)
    const sAuditRes = await fetch(`${BASE_URL}/admin/audit-logs`, {
      headers: { Authorization: `Bearer ${tokenSeller}` },
    });
    assert(sAuditRes.status === 403, 'Seller forbidden from Admin Audit Logs (HTTP 403)');

    // Buyer attempting Admin Product Approval (403)
    const bApproveRes = await fetch(`${BASE_URL}/admin/products/${productId}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    assert(bApproveRes.status === 403, 'Buyer forbidden from approving products (HTTP 403)');

    // Guest attempting Protected Route (401)
    const guestRes = await fetch(`${BASE_URL}/auth/me`);
    assert(guestRes.status === 401, 'Guest rejected from protected profile endpoint (HTTP 401)');

    // -------------------------------------------------------------
    // SECTION 4: ZERO PAYMENT INTEGRITY VALIDATION
    // -------------------------------------------------------------
    console.log('\n--- SECTION 4: ZERO PAYMENT INTEGRITY VALIDATION ---');

    const singleTrxRes = await fetch(`${BASE_URL}/transactions/${transactionId}`, {
      headers: { Authorization: `Bearer ${tokenBuyer2}` },
    });
    const singleTrxData = await singleTrxRes.json();
    assert(singleTrxRes.status === 200, 'Deal Record retrieved successfully (HTTP 200)');
    assert(singleTrxData.transaction?.paymentMethod === undefined, 'No paymentMethod field in response');
    assert(singleTrxData.transaction?.paymentStatus === undefined, 'No paymentStatus field in response');
    assert(singleTrxData.transaction?.invoiceNumber === undefined, 'No invoiceNumber in response');
    assert(singleTrxData.transaction?.platformFee === undefined, 'No platformFee in response');

    // Verify Audit Trail for the entire workflow
    const auditLogsRes = await fetch(`${BASE_URL}/admin/audit-logs?limit=50`, {
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    const auditLogsData = await auditLogsRes.json();
    const actions = auditLogsData.logs.map((l) => l.action);
    assert(actions.includes('USER_REGISTERED'), 'Audit log records USER_REGISTERED');
    assert(actions.includes('PRODUCT_CREATED'), 'Audit log records PRODUCT_CREATED');
    assert(actions.includes('ADMIN_APPROVED_PRODUCT'), 'Audit log records ADMIN_APPROVED_PRODUCT');
    assert(actions.includes('AUCTION_PUBLISHED'), 'Audit log records AUCTION_PUBLISHED');
    assert(actions.includes('BID_PLACED'), 'Audit log records BID_PLACED');
    assert(actions.includes('ADMIN_GENERATED_DEAL_RECORD'), 'Audit log records ADMIN_GENERATED_DEAL_RECORD');
    assert(actions.includes('DEAL_COMPLETED'), 'Audit log records DEAL_COMPLETED');
    assert(actions.includes('REVIEW_CREATED'), 'Audit log records REVIEW_CREATED');

  } catch (err) {
    console.error('Fatal test exception in Phase 14 E2E:', err);
    failed++;
  }

  console.log('\n========================================================');
  console.log(`PHASE 14 FINAL E2E SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log('========================================================\n');

  process.exit(failed > 0 ? 1 : 0);
}

runPhase14FinalTests();
