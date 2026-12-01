/**
 * PHASE 7 TEST SUITE: TRANSACTION DETAILS DOCUMENT & COMPLETE PAYMENT REMOVAL
 * Validates complete zero-payment architecture, transaction details document schema,
 * immutable address snapshots, deal status progression, idempotent trust updates,
 * bidirectional reviews, and security isolation.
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

const runPhase7Tests = async () => {
  console.log('=== PHASE 7 TRANSACTION DETAILS DOCUMENT & PAYMENT REMOVAL TESTS ===\n');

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

    // 2. Register Seller
    const sellerRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Seller P7 ${timestamp}`,
        email: `seller_p7_${timestamp}@example.com`,
        password: 'Password@123',
        phone: '9876543210',
        role: 'SELLER',
      }),
    });
    const sellerData = await sellerRes.json();
    const tokenSeller = sellerData.token;
    const sellerId = sellerData.user?.id || sellerData.user?._id;

    // Set Seller Address
    await fetch(`${BASE_URL}/users/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenSeller}` },
      body: JSON.stringify({
        address: {
          street: '12 Marine Drive',
          city: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400020',
          country: 'India',
        },
      }),
    });

    // 3. Register Unrelated Seller (for authorization boundary test)
    const seller2Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Seller2 P7 ${timestamp}`,
        email: `seller2_p7_${timestamp}@example.com`,
        password: 'Password@123',
        role: 'SELLER',
      }),
    });
    const tokenSeller2 = (await seller2Res.json()).token;

    // 4. Register Buyer 1 (Winner)
    const buyer1Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Buyer 1 P7 ${timestamp}`,
        email: `buyer1_p7_${timestamp}@example.com`,
        password: 'Password@123',
        phone: '9811223344',
        role: 'BUYER',
      }),
    });
    const buyer1Data = await buyer1Res.json();
    const tokenBuyer1 = buyer1Data.token;
    const buyer1Id = buyer1Data.user?.id || buyer1Data.user?._id;

    // Set Buyer 1 Address
    await fetch(`${BASE_URL}/users/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({
        address: {
          street: '45 Residency Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560025',
          country: 'India',
        },
      }),
    });

    // 5. Register Buyer 2 (Unrelated Buyer)
    const buyer2Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Buyer 2 P7 ${timestamp}`,
        email: `buyer2_p7_${timestamp}@example.com`,
        password: 'Password@123',
        role: 'BUYER',
      }),
    });
    const tokenBuyer2 = (await buyer2Res.json()).token;

    // 6. Create & Approve Product
    const prodRes = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenSeller}` },
      body: JSON.stringify({
        title: `Sony Alpha Camera ${timestamp}`,
        description: 'Professional Mirrorless 4K Camera Body',
        category: 'Electronics',
        condition: 'LIKE_NEW',
        location: 'Mumbai, India',
        images: ['/uploads/products/camera.jpg'],
        startingPrice: 75000,
      }),
    });
    const prodData = await prodRes.json();
    const productId = prodData.product?._id;

    await fetch(`${BASE_URL}/products/${productId}/submit`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSeller}` },
    });

    await fetch(`${BASE_URL}/admin/products/${productId}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });

    // 7. Test 2: Invalid/Live auction cannot create transaction
    const liveStartDate = new Date(Date.now() - 60000).toISOString();
    const liveEndDate = new Date(Date.now() + 4000).toISOString();

    const aucRes = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenSeller}` },
      body: JSON.stringify({
        productId,
        title: `Sony Camera Auction ${timestamp}`,
        description: 'Live auction test',
        startingPrice: 75000,
        reservePrice: 80000,
        bidIncrement: 5000,
        startDate: liveStartDate,
        endDate: liveEndDate,
      }),
    });
    const aucData = await aucRes.json();
    const auctionId = aucData.auction?._id;

    await fetch(`${BASE_URL}/auctions/${auctionId}/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSeller}` },
    });

    // Test 2: Cannot create transaction from LIVE auction
    const liveTxRes = await fetch(`${BASE_URL}/admin/transactions/from-auction/${auctionId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    assert(liveTxRes.status === 400, 'Invalid / LIVE auction cannot create transaction (HTTP 400)');

    // 8. Place Bids: Buyer 1 meets reserve
    await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({ auctionId, amount: 75000 }),
    });

    await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({ auctionId, amount: 85000 }),
    });

    // Wait for auction endDate to conclude
    await new Promise((r) => setTimeout(r, 5000));
    await fetch(`${BASE_URL}/auctions/${auctionId}`);

    // Test 1: Transaction exists after valid completed auction
    const createTxRes = await fetch(`${BASE_URL}/admin/transactions/from-auction/${auctionId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    assert(createTxRes.status === 201, 'Transaction created after valid completed auction (HTTP 201)');

    const txData = await createTxRes.json();
    const transaction = txData.transaction;
    const transactionId = transaction?._id;

    // Test 5: Duplicate transaction blocked
    const dupTxRes = await fetch(`${BASE_URL}/admin/transactions/from-auction/${auctionId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    assert(dupTxRes.status === 400, 'Duplicate transaction blocked for same auction (HTTP 400)');

    // Test 6-9: Buyer and Seller snapshot integrity
    assert(transaction.buyerSnapshot?.name === `Buyer 1 P7 ${timestamp}`, 'Buyer snapshot name correct');
    assert(transaction.buyerSnapshot?.phone === '9811223344', 'Buyer snapshot phone correct');
    assert(transaction.buyerSnapshot?.address?.city === 'Bengaluru', 'Buyer address snapshot correct');
    assert(transaction.sellerSnapshot?.name === `Seller P7 ${timestamp}`, 'Seller snapshot name correct');
    assert(transaction.sellerSnapshot?.phone === '9876543210', 'Seller snapshot phone correct');
    assert(transaction.sellerSnapshot?.address?.city === 'Mumbai', 'Seller address snapshot correct');

    // Test 10: Winning amount is exact winning bid (85000)
    assert(transaction.amount === 85000, 'Winning amount matches winning bid (85,000)');

    // Test 11: Transaction status correct (PENDING)
    assert(transaction.transactionStatus === 'PENDING', 'Initial transaction status is PENDING');

    // Test 23: Complete payment removal — No payment fields exist
    assert(transaction.paymentMethod === undefined, 'No paymentMethod field exists in Transaction schema');
    assert(transaction.paymentStatus === undefined, 'No paymentStatus field exists in Transaction schema');

    // Test 24: Payment status endpoint does not exist
    const deadPaymentRes = await fetch(`${BASE_URL}/transactions/${transactionId}/payment-status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenSeller}` },
      body: JSON.stringify({ paymentStatus: 'RECEIVED' }),
    });
    assert(deadPaymentRes.status === 404, 'No payment API exists on platform (HTTP 404)');

    // Test 12: Buyer can view own transaction
    const buyerViewRes = await fetch(`${BASE_URL}/transactions/${transactionId}`, {
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    assert(buyerViewRes.status === 200, 'Buyer can view own transaction document (HTTP 200)');

    // Test 13: Seller can view own transaction
    const sellerViewRes = await fetch(`${BASE_URL}/transactions/${transactionId}`, {
      headers: { Authorization: `Bearer ${tokenSeller}` },
    });
    assert(sellerViewRes.status === 200, 'Seller can view own transaction document (HTTP 200)');

    // Test 14: Admin can view transaction
    const adminViewRes = await fetch(`${BASE_URL}/admin/transactions/${transactionId}`, {
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    assert(adminViewRes.status === 200, 'Admin can view any platform transaction document (HTTP 200)');

    // Test 15: Unauthorized buyer blocked
    const buyer2ResCheck = await fetch(`${BASE_URL}/transactions/${transactionId}`, {
      headers: { Authorization: `Bearer ${tokenBuyer2}` },
    });
    assert(buyer2ResCheck.status === 403, 'Unauthorized buyer access blocked (HTTP 403)');

    // Test 16: Unauthorized seller blocked
    const seller2ResCheck = await fetch(`${BASE_URL}/transactions/${transactionId}`, {
      headers: { Authorization: `Bearer ${tokenSeller2}` },
    });
    assert(seller2ResCheck.status === 403, 'Unauthorized seller access blocked (HTTP 403)');

    // Test 17: Product and Trust details populated in Transaction Details
    const txDetails = (await buyerViewRes.json()).transaction;
    assert(txDetails.product?.title !== undefined, 'Product details populated in Transaction Details');
    assert(txDetails.buyer?.trustScore !== undefined, 'Buyer trust score populated in Transaction Details');
    assert(txDetails.seller?.trustScore !== undefined, 'Seller trust score populated in Transaction Details');

    // Test 18: Transaction status transitions to CONFIRMED
    const confRes = await fetch(`${BASE_URL}/transactions/${transactionId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({ transactionStatus: 'CONFIRMED' }),
    });
    assert(confRes.status === 200, 'Transaction status transitions to CONFIRMED (HTTP 200)');

    // Test 31: Review before completion rejected
    const earlyRevRes = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({ transactionId, rating: 5, comment: 'Premature review' }),
    });
    assert(earlyRevRes.status === 400, 'Review before deal completion rejected (HTTP 400)');

    // Test 19 & 20: Transaction transitions to COMPLETED and updates Trust Score (+5)
    const buyerScoreBefore = (await (await fetch(`${BASE_URL}/users/profile`, { headers: { Authorization: `Bearer ${tokenBuyer1}` } })).json()).user.trustScore;

    const compRes = await fetch(`${BASE_URL}/transactions/${transactionId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenSeller}` },
      body: JSON.stringify({ transactionStatus: 'COMPLETED' }),
    });
    assert(compRes.status === 200, 'Transaction status transitions to COMPLETED (HTTP 200)');

    const buyerAfter = (await (await fetch(`${BASE_URL}/users/profile`, { headers: { Authorization: `Bearer ${tokenBuyer1}` } })).json()).user;
    assert(buyerAfter.trustScore === buyerScoreBefore + 5, 'Completed transaction increments trustScore (+5)');
    assert(buyerAfter.successfulDeals === 1, 'Completed transaction increments successfulDeals (1)');

    // Test 22: Re-processing completed transaction does not increment twice (idempotent)
    await fetch(`${BASE_URL}/transactions/${transactionId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenSeller}` },
      body: JSON.stringify({ transactionStatus: 'COMPLETED' }),
    });
    const buyerAfterDup = (await (await fetch(`${BASE_URL}/users/profile`, { headers: { Authorization: `Bearer ${tokenBuyer1}` } })).json()).user;
    assert(buyerAfterDup.trustScore === buyerAfter.trustScore, 'Re-processing completed deal does not increment trust twice (idempotent)');

    // Test 32 & 33: Rating bounds validation
    const lowRatingRes = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({ transactionId, rating: 0 }),
    });
    assert(lowRatingRes.status === 400, 'Rating below 1 rejected (HTTP 400)');

    const highRatingRes = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({ transactionId, rating: 6 }),
    });
    assert(highRatingRes.status === 400, 'Rating above 5 rejected (HTTP 400)');

    // Test 27: Buyer review works
    const buyerRevRes = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({ transactionId, rating: 5, comment: 'Superb deal, pristine camera condition!' }),
    });
    assert(buyerRevRes.status === 201, 'Buyer can review seller after completed deal (HTTP 201)');

    // Test 29: Duplicate review blocked
    const dupRevRes = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({ transactionId, rating: 4 }),
    });
    assert(dupRevRes.status === 400, 'Duplicate review blocked (HTTP 400)');

    // Test 28: Seller review works
    const sellerRevRes = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenSeller}` },
      body: JSON.stringify({ transactionId, rating: 5, comment: 'Prompt communication, seamless deal.' }),
    });
    assert(sellerRevRes.status === 201, 'Seller can review buyer after completed deal (HTTP 201)');

    // Test 34: Seller averageRating calculated correctly
    const sellerProfile = (await (await fetch(`${BASE_URL}/users/profile`, { headers: { Authorization: `Bearer ${tokenSeller}` } })).json()).user;
    assert(sellerProfile.averageRating === 5.0, 'Seller averageRating updated to 5.0');
  } catch (error) {
    console.error('Fatal test execution error:', error);
    failed++;
  }

  console.log(`\n========================================`);
  console.log(`PHASE 7 TEST SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
};

runPhase7Tests();
