/**
 * PHASE 8 TEST SUITE: DISPUTE & RESOLUTION MANAGEMENT
 * Validates participant authorization, dispute creation, response system,
 * admin adjudication, idempotent trust penalties, dispute counting, and security boundaries.
 */

const BASE_URL = 'http://localhost:5000/api';

let passed = 0;
let failed = 0;

const assert = (condition, testName) => {
  if (condition) {
    console.log(`✅ PASS: ${testName}`);
    passed++;
  } else {
    console.error(`❌ FAIL: ${testName}`);
    failed++;
  }
};

const runPhase8Tests = async () => {
  console.log('=== PHASE 8 DISPUTE & RESOLUTION MANAGEMENT INTEGRATION & SECURITY TESTS ===\n');

  try {
    const timestamp = Date.now();

    // 1. Admin Login
    const adminRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@auction.com', password: 'Admin@12345' }),
    });
    const adminData = await adminRes.json();
    const tokenAdmin = adminData.token;

    // 2. Register Seller 1
    const seller1Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Seller 1 P8 ${timestamp}`,
        email: `seller1_p8_${timestamp}@example.com`,
        password: 'Password@123',
        phone: '9876543210',
        role: 'SELLER',
      }),
    });
    const seller1Data = await seller1Res.json();
    const tokenSeller1 = seller1Data.token;
    const seller1Id = seller1Data.user?.id || seller1Data.user?._id;

    // 3. Register Unrelated Seller 2
    const seller2Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Seller 2 P8 ${timestamp}`,
        email: `seller2_p8_${timestamp}@example.com`,
        password: 'Password@123',
        role: 'SELLER',
      }),
    });
    const tokenSeller2 = (await seller2Res.json()).token;

    // 4. Register Buyer 1
    const buyer1Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Buyer 1 P8 ${timestamp}`,
        email: `buyer1_p8_${timestamp}@example.com`,
        password: 'Password@123',
        phone: '9811223344',
        role: 'BUYER',
      }),
    });
    const buyer1Data = await buyer1Res.json();
    const tokenBuyer1 = buyer1Data.token;
    const buyer1Id = buyer1Data.user?.id || buyer1Data.user?._id;

    // 5. Register Unrelated Buyer 2
    const buyer2Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Buyer 2 P8 ${timestamp}`,
        email: `buyer2_p8_${timestamp}@example.com`,
        password: 'Password@123',
        role: 'BUYER',
      }),
    });
    const tokenBuyer2 = (await buyer2Res.json()).token;

    // 6. Create, Approve Product & Auction & Complete Deal
    const prodRes = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenSeller1}` },
      body: JSON.stringify({
        title: `MacBook Pro M3 ${timestamp}`,
        description: 'Pristine 16-inch MacBook Pro Space Black',
        category: 'Electronics',
        condition: 'LIKE_NEW',
        location: 'Bengaluru, India',
        images: ['/uploads/products/macbook.jpg'],
        startingPrice: 150000,
      }),
    });
    const prodData = await prodRes.json();
    const productId = prodData.product?._id;

    await fetch(`${BASE_URL}/products/${productId}/submit`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSeller1}` },
    });

    await fetch(`${BASE_URL}/admin/products/${productId}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });

    const aucRes = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenSeller1}` },
      body: JSON.stringify({
        productId,
        title: `MacBook Pro Auction ${timestamp}`,
        description: 'MacBook Pro live auction description text for phase 8 tests',
        startingPrice: 150000,
        reservePrice: 160000,
        bidIncrement: 5000,
        startDate: new Date(Date.now() - 60000).toISOString(),
        endDate: new Date(Date.now() + 4000).toISOString(),
      }),
    });
    const aucData = await aucRes.json();
    const auctionId = aucData.auction?._id;

    await fetch(`${BASE_URL}/auctions/${auctionId}/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSeller1}` },
    });

    // Place winning bid
    await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({ auctionId, amount: 165000 }),
    });

    await new Promise((r) => setTimeout(r, 5000));
    await fetch(`${BASE_URL}/auctions/${auctionId}`);

    // Create transaction
    const txRes = await fetch(`${BASE_URL}/admin/transactions/from-auction/${auctionId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    const txData = await txRes.json();
    if (txRes.status !== 201) {
      console.log('DEBUG txRes:', txRes.status, txData);
    }
    const transactionId = txData.transaction?._id;

    // Test 1: Unauthenticated dispute creation -> 401
    const unauthDisputeRes = await fetch(`${BASE_URL}/disputes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transactionId,
        reason: 'PRODUCT_NOT_AS_DESCRIBED',
        description: 'The laptop was dented and not in pristine condition.',
      }),
    });
    assert(unauthDisputeRes.status === 401, 'Unauthenticated dispute creation rejected (HTTP 401)');

    // Test 2: Non-participant cannot create dispute -> 403
    const nonPartDisputeRes = await fetch(`${BASE_URL}/disputes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer2}` },
      body: JSON.stringify({
        transactionId,
        reason: 'PRODUCT_NOT_AS_DESCRIBED',
        description: 'The laptop was dented and not in pristine condition.',
      }),
    });
    assert(nonPartDisputeRes.status === 403, 'Non-participant cannot create dispute (HTTP 403)');

    // Test 7: Invalid transaction ID -> 404
    const fakeTxId = '660000000000000000000000';
    const fakeTxDisputeRes = await fetch(`${BASE_URL}/disputes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({
        transactionId: fakeTxId,
        reason: 'PRODUCT_NOT_AS_DESCRIBED',
        description: 'The laptop was dented and not in pristine condition.',
      }),
    });
    assert(fakeTxDisputeRes.status === 404, 'Dispute on non-existent transaction rejected (HTTP 404)');

    // Test 10: Invalid dispute reason -> 400
    const badReasonRes = await fetch(`${BASE_URL}/disputes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({
        transactionId,
        reason: 'INVALID_REASON_CODE',
        description: 'The laptop was dented and not in pristine condition.',
      }),
    });
    assert(badReasonRes.status === 400, 'Invalid dispute reason rejected (HTTP 400)');

    // Test 11: Description below 20 characters -> 400
    const shortDescRes = await fetch(`${BASE_URL}/disputes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({
        transactionId,
        reason: 'PRODUCT_NOT_AS_DESCRIBED',
        description: 'Too short',
      }),
    });
    assert(shortDescRes.status === 400, 'Dispute description below minimum characters rejected (HTTP 400)');

    // Test 3: Buyer can create dispute on own transaction -> 201
    const validBuyerDisputeRes = await fetch(`${BASE_URL}/disputes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({
        transactionId,
        reason: 'PRODUCT_NOT_AS_DESCRIBED',
        description: 'The laptop chassis has deep scratches and screen bleeding that was not listed.',
      }),
    });
    assert(validBuyerDisputeRes.status === 201, 'Buyer can create dispute on own transaction (HTTP 201)');

    const disputeData = await validBuyerDisputeRes.json();
    const dispute = disputeData.dispute;
    const disputeId = dispute?._id;

    // Test 5 & 6: raisedBy and againstUser securely derived
    assert(
      dispute.raisedBy?._id === buyer1Id || dispute.raisedBy === buyer1Id,
      'raisedBy derived securely from auth token'
    );
    assert(
      dispute.againstUser?._id === seller1Id || dispute.againstUser === seller1Id,
      'againstUser derived accurately from transaction seller'
    );

    // Test 8: Duplicate OPEN dispute blocked -> 400
    const dupDisputeRes = await fetch(`${BASE_URL}/disputes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({
        transactionId,
        reason: 'PRODUCT_NOT_AS_DESCRIBED',
        description: 'Duplicate dispute attempt while active case is open.',
      }),
    });
    assert(dupDisputeRes.status === 400, 'Duplicate active dispute on same deal blocked (HTTP 400)');

    // Test 23: OPEN dispute does NOT prematurely reduce trust score
    const seller1Profile = (await (await fetch(`${BASE_URL}/users/profile`, { headers: { Authorization: `Bearer ${tokenSeller1}` } })).json()).user;
    assert(seller1Profile.trustScore === 50, 'OPEN dispute does not automatically penalize trust score');

    // Test 12: Participant can view dispute -> 200
    const buyerGetRes = await fetch(`${BASE_URL}/disputes/${disputeId}`, {
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    assert(buyerGetRes.status === 200, 'Buyer participant can view dispute details (HTTP 200)');

    // Test 13: Non-participant cannot view dispute -> 403
    const unauthGetRes = await fetch(`${BASE_URL}/disputes/${disputeId}`, {
      headers: { Authorization: `Bearer ${tokenBuyer2}` },
    });
    assert(unauthGetRes.status === 403, 'Non-participant cannot view dispute details (HTTP 403)');

    // Test 14: Accused Seller can respond to dispute -> 201
    const sellerRespRes = await fetch(`${BASE_URL}/disputes/${disputeId}/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenSeller1}` },
      body: JSON.stringify({
        message: 'The laptop was packed in mint factory condition. Requesting photos to review claims.',
      }),
    });
    assert(sellerRespRes.status === 201, 'Accused participant can submit response statement (HTTP 201)');

    // Test 15: Unauthorized non-participant response blocked -> 403
    const unauthRespRes = await fetch(`${BASE_URL}/disputes/${disputeId}/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer2}` },
      body: JSON.stringify({
        message: 'Intruding third party response that should fail.',
      }),
    });
    assert(unauthRespRes.status === 403, 'Unauthorized response submission rejected (HTTP 403)');

    // Test 16: Admin can view all disputes -> 200
    const adminListRes = await fetch(`${BASE_URL}/admin/disputes`, {
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    assert(adminListRes.status === 200, 'Admin can view all platform disputes (HTTP 200)');

    // Test 17 & 18: Buyer & Seller cannot access Admin dispute routes -> 403
    const buyerAdminRes = await fetch(`${BASE_URL}/admin/disputes`, {
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    assert(buyerAdminRes.status === 403, 'Buyer access to admin dispute routes blocked (HTTP 403)');

    const sellerAdminRes = await fetch(`${BASE_URL}/admin/disputes`, {
      headers: { Authorization: `Bearer ${tokenSeller1}` },
    });
    assert(sellerAdminRes.status === 403, 'Seller access to admin dispute routes blocked (HTTP 403)');

    // Test 19: Admin can triage / update dispute status & priority -> 200
    const triageRes = await fetch(`${BASE_URL}/admin/disputes/${disputeId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenAdmin}` },
      body: JSON.stringify({ status: 'UNDER_REVIEW', priority: 'HIGH' }),
    });
    assert(triageRes.status === 200, 'Admin can update dispute triage status & priority (HTTP 200)');

    // Test 21: Resolution without note (<20 chars) rejected -> 400
    const shortNoteRes = await fetch(`${BASE_URL}/admin/disputes/${disputeId}/resolve`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenAdmin}` },
      body: JSON.stringify({ decision: 'FAVOR_BUYER', note: 'Too short' }),
    });
    assert(shortNoteRes.status === 400, 'Resolution without sufficient note rejected (HTTP 400)');

    // Test 22: Invalid resolution decision rejected -> 400
    const badDecisionRes = await fetch(`${BASE_URL}/admin/disputes/${disputeId}/resolve`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenAdmin}` },
      body: JSON.stringify({ decision: 'INVALID_DECISION', note: 'A comprehensive explanation note.' }),
    });
    assert(badDecisionRes.status === 400, 'Invalid resolution decision rejected (HTTP 400)');

    // Test 20 & 25 & 26: Admin resolves dispute in favor of buyer (penalizing seller)
    const resolveRes = await fetch(`${BASE_URL}/admin/disputes/${disputeId}/resolve`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenAdmin}` },
      body: JSON.stringify({
        decision: 'FAVOR_BUYER',
        note: 'Investigation confirmed unlisted physical defects. Ruling in favor of buyer with seller trust penalty.',
      }),
    });
    assert(resolveRes.status === 200, 'Admin can resolve dispute with binding decision (HTTP 200)');

    const sellerAfterPenalty = (await (await fetch(`${BASE_URL}/users/profile`, { headers: { Authorization: `Bearer ${tokenSeller1}` } })).json()).user;
    assert(sellerAfterPenalty.trustScore === 40, 'Ruling in favor of buyer reduces seller trust score (-10)');
    assert(sellerAfterPenalty.disputeCount === 1, 'Seller dispute count incremented once (1)');

    // Test 27: Re-resolving already penalized dispute is idempotent (does not double-penalize)
    await fetch(`${BASE_URL}/admin/disputes/${disputeId}/resolve`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenAdmin}` },
      body: JSON.stringify({
        decision: 'FAVOR_BUYER',
        note: 'Duplicate resolution execution attempt on already finalized dispute.',
      }),
    });
    const sellerAfterDup = (await (await fetch(`${BASE_URL}/users/profile`, { headers: { Authorization: `Bearer ${tokenSeller1}` } })).json()).user;
    assert(sellerAfterDup.trustScore === 40, 'Re-resolution does not double-penalize trust score (idempotent)');
    assert(sellerAfterDup.disputeCount === 1, 'Re-resolution does not double-increment dispute count (idempotent)');

    // Test 32: Dispute timeline contains create, response, and resolution events
    const disputeDetails = (await (await fetch(`${BASE_URL}/disputes/${disputeId}`, { headers: { Authorization: `Bearer ${tokenBuyer1}` } })).json());
    assert(disputeDetails.responses?.length === 1, 'Dispute timeline records participant response');
    assert(disputeDetails.dispute?.resolution?.decision === 'FAVOR_BUYER', 'Dispute records final admin resolution');

    // Test 33: Buyer My Disputes endpoint works
    const myDisputesRes = await fetch(`${BASE_URL}/disputes/my-disputes`, {
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    assert(myDisputesRes.status === 200, 'Buyer My Disputes endpoint returns list (HTTP 200)');

    // Test 34: Seller My Disputes endpoint works
    const sellerDisputesRes = await fetch(`${BASE_URL}/disputes/my-disputes`, {
      headers: { Authorization: `Bearer ${tokenSeller1}` },
    });
    assert(sellerDisputesRes.status === 200, 'Seller My Disputes endpoint returns list (HTTP 200)');

    // Test 35: CANCEL_TRANSACTION changes transaction status to CANCELLED
    // Create another deal to test CANCEL_TRANSACTION resolution
    const prod2Res = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenSeller1}` },
      body: JSON.stringify({
        title: `iPad Pro ${timestamp}`,
        description: 'iPad Pro 12.9 Space Gray',
        category: 'Electronics',
        condition: 'LIKE_NEW',
        location: 'Mumbai, India',
        images: ['/uploads/products/ipad.jpg'],
        startingPrice: 80000,
      }),
    });
    const prod2Id = (await prod2Res.json()).product?._id;
    await fetch(`${BASE_URL}/products/${prod2Id}/submit`, { method: 'PATCH', headers: { Authorization: `Bearer ${tokenSeller1}` } });
    await fetch(`${BASE_URL}/admin/products/${prod2Id}/approve`, { method: 'PATCH', headers: { Authorization: `Bearer ${tokenAdmin}` } });

    const auc2Res = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenSeller1}` },
      body: JSON.stringify({
        productId: prod2Id,
        title: `iPad Pro Auction ${timestamp}`,
        description: 'iPad Pro live auction description text for phase 8 tests',
        startingPrice: 80000,
        reservePrice: 80000,
        bidIncrement: 5000,
        startDate: new Date(Date.now() - 60000).toISOString(),
        endDate: new Date(Date.now() + 4000).toISOString(),
      }),
    });
    const auc2Data = await auc2Res.json();
    const auc2Id = auc2Data.auction?._id;
    await fetch(`${BASE_URL}/auctions/${auc2Id}/publish`, { method: 'PATCH', headers: { Authorization: `Bearer ${tokenSeller1}` } });
    await fetch(`${BASE_URL}/bids`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` }, body: JSON.stringify({ auctionId: auc2Id, amount: 85000 }) });
    await new Promise((r) => setTimeout(r, 5000));
    await fetch(`${BASE_URL}/auctions/${auc2Id}`);

    const tx2Res = await fetch(`${BASE_URL}/admin/transactions/from-auction/${auc2Id}`, { method: 'POST', headers: { Authorization: `Bearer ${tokenAdmin}` } });
    const tx2Id = (await tx2Res.json()).transaction?._id;

    // Raise dispute on tx2
    const dsp2Res = await fetch(`${BASE_URL}/disputes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({
        transactionId: tx2Id,
        reason: 'TRANSACTION_PROBLEM',
        description: 'Seller refused mutual handover. Requesting deal cancellation.',
      }),
    });
    const dsp2Id = (await dsp2Res.json()).dispute?._id;

    // Admin resolves with CANCEL_TRANSACTION
    await fetch(`${BASE_URL}/admin/disputes/${dsp2Id}/resolve`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenAdmin}` },
      body: JSON.stringify({
        decision: 'CANCEL_TRANSACTION',
        note: 'Cancelling deal agreement due to communication breakdown.',
      }),
    });

    const tx2Updated = (await (await fetch(`${BASE_URL}/transactions/${tx2Id}`, { headers: { Authorization: `Bearer ${tokenBuyer1}` } })).json()).transaction;
    assert(tx2Updated.transactionStatus === 'CANCELLED', 'CANCEL_TRANSACTION resolution updates transaction status to CANCELLED');

    // Test 36: Buyer cancels own open dispute
    const prod3Res = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenSeller1}` },
      body: JSON.stringify({
        title: `Sony Headphones ${timestamp}`,
        description: 'Sony WH-1000XM5 Noise Canceling Headphones',
        category: 'Electronics',
        condition: 'NEW',
        location: 'Bengaluru, India',
        images: ['/uploads/products/headphones.jpg'],
        startingPrice: 20000,
      }),
    });
    const prod3Id = (await prod3Res.json()).product?._id;
    await fetch(`${BASE_URL}/products/${prod3Id}/submit`, { method: 'PATCH', headers: { Authorization: `Bearer ${tokenSeller1}` } });
    await fetch(`${BASE_URL}/admin/products/${prod3Id}/approve`, { method: 'PATCH', headers: { Authorization: `Bearer ${tokenAdmin}` } });

    const auc3Res = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenSeller1}` },
      body: JSON.stringify({
        productId: prod3Id,
        title: `Sony Headphones Auction ${timestamp}`,
        description: 'Live auction description for headphones',
        startingPrice: 20000,
        reservePrice: 20000,
        bidIncrement: 1000,
        startDate: new Date(Date.now() - 60000).toISOString(),
        endDate: new Date(Date.now() + 4000).toISOString(),
      }),
    });
    const auc3Id = (await auc3Res.json()).auction?._id;
    await fetch(`${BASE_URL}/auctions/${auc3Id}/publish`, { method: 'PATCH', headers: { Authorization: `Bearer ${tokenSeller1}` } });
    await fetch(`${BASE_URL}/bids`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` }, body: JSON.stringify({ auctionId: auc3Id, amount: 22000 }) });
    await new Promise((r) => setTimeout(r, 5000));
    await fetch(`${BASE_URL}/auctions/${auc3Id}`);

    const tx3Res = await fetch(`${BASE_URL}/admin/transactions/from-auction/${auc3Id}`, { method: 'POST', headers: { Authorization: `Bearer ${tokenAdmin}` } });
    const tx3Id = (await tx3Res.json()).transaction?._id;

    const dsp3Res = await fetch(`${BASE_URL}/disputes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({
        transactionId: tx3Id,
        reason: 'OTHER',
        description: 'Initiator created dispute but resolved amicably offline.',
      }),
    });
    const dsp3Id = (await dsp3Res.json()).dispute?._id;

    // Buyer cancels dispute
    const cancelRes = await fetch(`${BASE_URL}/disputes/${dsp3Id}/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    assert(cancelRes.status === 200, 'Buyer can cancel own OPEN dispute (HTTP 200)');

    const dsp3Data = (await cancelRes.json()).dispute;
    assert(dsp3Data.status === 'CANCELLED', 'Cancelled dispute status is CANCELLED');

    // Test 37: Admin Manage Disputes search and priority filters work
    const filterRes = await fetch(`${BASE_URL}/admin/disputes?status=RESOLVED_BUYER`, {
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    assert(filterRes.status === 200, 'Admin can filter disputes by status (HTTP 200)');
    const filterData = await filterRes.json();
    assert(filterData.disputes.length > 0, 'Admin dispute status filter returns resolved cases');

  } catch (error) {
    console.error('Fatal test execution error:', error);
    failed++;
  }

  console.log(`\n========================================`);
  console.log(`PHASE 8 TEST SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
};

runPhase8Tests();
