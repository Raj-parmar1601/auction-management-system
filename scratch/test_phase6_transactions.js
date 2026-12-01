/**
 * PHASE 6 TEST SUITE: TRANSACTION & TRUST MANAGEMENT
 * Validates offline deal records, buyer/seller snapshots, offline payment verification,
 * idempotent trust calculations, rating/review lifecycle, and access control isolation.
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

const runPhase6Tests = async () => {
  console.log('=== PHASE 6 TRANSACTION & TRUST MANAGEMENT INTEGRATION & SECURITY TESTS ===\n');

  try {
    const timestamp = Date.now();

    // 1. Register Admin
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
        name: `Seller Tx ${timestamp}`,
        email: `seller_tx_${timestamp}@example.com`,
        password: 'Password@123',
        phone: '9876543210',
        role: 'SELLER',
      }),
    });
    const sellerData = await sellerRes.json();
    const tokenSeller = sellerData.token;
    const sellerId = sellerData.user?.id || sellerData.user?._id;

    // Update Seller Address in Profile
    await fetch(`${BASE_URL}/users/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenSeller}` },
      body: JSON.stringify({
        address: { street: '100 Seller St', city: 'Mumbai', state: 'Maharashtra', pincode: '400001', country: 'India' },
      }),
    });

    // 3. Register Unrelated Seller (for cross-access checks)
    const seller2Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Seller2 Tx ${timestamp}`,
        email: `seller2_tx_${timestamp}@example.com`,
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
        name: `Buyer 1 Tx ${timestamp}`,
        email: `buyer1_tx_${timestamp}@example.com`,
        password: 'Password@123',
        phone: '9123456789',
        role: 'BUYER',
      }),
    });
    const buyer1Data = await buyer1Res.json();
    const tokenBuyer1 = buyer1Data.token;
    const buyer1Id = buyer1Data.user?.id || buyer1Data.user?._id;

    // Update Buyer 1 Address in Profile
    await fetch(`${BASE_URL}/users/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({
        address: { street: '200 Buyer Blvd', city: 'Bengaluru', state: 'Karnataka', pincode: '560001', country: 'India' },
      }),
    });

    // 5. Register Buyer 2 (Unrelated Buyer)
    const buyer2Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Buyer 2 Tx ${timestamp}`,
        email: `buyer2_tx_${timestamp}@example.com`,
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
        title: `MacBook Pro Deal ${timestamp}`,
        description: 'Brand new sealed laptop for deal testing',
        category: 'Electronics',
        condition: 'NEW',
        location: 'Bengaluru, India',
        images: ['/uploads/products/macbook.jpg'],
        startingPrice: 50000,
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

    // 7. Create Auction (Live now)
    const startDate = new Date(Date.now() - 60000).toISOString();
    const endDate = new Date(Date.now() + 5000).toISOString();

    const aucRes = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenSeller}` },
      body: JSON.stringify({
        productId: productId,
        title: `MacBook Deal Auction ${timestamp}`,
        description: 'Auction for phase 6 deal testing',
        startingPrice: 50000,
        reservePrice: 60000,
        bidIncrement: 5000,
        startDate,
        endDate,
      }),
    });
    const aucData = await aucRes.json();
    const auctionId = aucData.auction?._id;

    await fetch(`${BASE_URL}/auctions/${auctionId}/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSeller}` },
    });

    // Test 1: Cannot create transaction from LIVE auction
    const liveTxRes = await fetch(`${BASE_URL}/admin/transactions/from-auction/${auctionId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenAdmin}` },
    });
    assert(liveTxRes.status === 400, 'Cannot create transaction from LIVE auction (HTTP 400)');

    // Place Bids: Buyer 1 bids meeting reserve
    await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({ auctionId, amount: 50000 }),
    });

    const winningBidRes = await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({ auctionId, amount: 65000 }),
    });
    const winningBidData = await winningBidRes.json();
    const winningBidId = winningBidData.bid?._id;

    // Wait for auction endDate to pass
    await new Promise((r) => setTimeout(r, 6000));

    // Force sync auction end and bid statuses
    await fetch(`${BASE_URL}/auctions/${auctionId}`);

    // Test 5: Can create transaction from ended auction with valid winner
    const createTxRes = await fetch(`${BASE_URL}/admin/transactions/from-auction/${auctionId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenAdmin}` },
      body: JSON.stringify({ paymentMethod: 'CHEQUE' }),
    });
    const txData = await createTxRes.json();
    if (createTxRes.status !== 201) {
      console.log('DEBUG createTxRes:', createTxRes.status, txData);
    }
    assert(createTxRes.status === 201, 'Can create transaction from ended auction with valid winner (HTTP 201)');
    const transaction = txData.transaction;
    const transactionId = transaction?._id;

    // Test 6: Duplicate transaction blocked
    const dupTxRes = await fetch(`${BASE_URL}/admin/transactions/from-auction/${auctionId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenAdmin}` },
    });
    assert(dupTxRes.status === 400, 'Duplicate transaction blocked (HTTP 400)');

    // Test 7-12: Transaction data integrity & Snapshots
    assert(transaction.amount === 65000, 'Transaction amount comes from winning bid (65000)');
    assert(transaction.buyer?._id === buyer1Id || transaction.buyer === buyer1Id, 'Buyer derived from winning bid');
    assert(transaction.seller?._id === sellerId || transaction.seller === sellerId, 'Seller derived from auction');
    assert(transaction.product?._id === productId || transaction.product === productId, 'Product derived from auction');
    assert(transaction.buyerSnapshot?.address?.city === 'Bengaluru', 'Buyer address snapshot created accurately');
    assert(transaction.sellerSnapshot?.address?.city === 'Mumbai', 'Seller address snapshot created accurately');

    // Test 13: Buyer can view own transaction
    const buyerViewRes = await fetch(`${BASE_URL}/transactions/${transactionId}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    assert(buyerViewRes.status === 200, 'Buyer can view own transaction (HTTP 200)');

    // Test 14: Buyer cannot view another buyer transaction
    const buyer2ViewRes = await fetch(`${BASE_URL}/transactions/${transactionId}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenBuyer2}` },
    });
    assert(buyer2ViewRes.status === 403, 'Buyer cannot view another buyer transaction (HTTP 403)');

    // Test 15: Seller can view own transaction
    const sellerViewRes = await fetch(`${BASE_URL}/transactions/${transactionId}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenSeller}` },
    });
    assert(sellerViewRes.status === 200, 'Seller can view own transaction (HTTP 200)');

    // Test 16: Seller cannot view unrelated transaction
    const seller2ViewRes = await fetch(`${BASE_URL}/transactions/${transactionId}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenSeller2}` },
    });
    assert(seller2ViewRes.status === 403, 'Seller cannot view unrelated transaction (HTTP 403)');

    // Test 17: Admin can view all transactions
    const adminViewRes = await fetch(`${BASE_URL}/admin/transactions/${transactionId}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    assert(adminViewRes.status === 200, 'Admin can view any transaction (HTTP 200)');

    // Test 18: No payment fields exist in transaction schema
    assert(transaction.paymentMethod === undefined, 'No paymentMethod field exists in transaction schema');
    assert(transaction.paymentStatus === undefined, 'No paymentStatus field exists in transaction schema');

    // Test 20: Payment status endpoint does not exist (HTTP 404)
    const deadPaymentRouteRes = await fetch(`${BASE_URL}/transactions/${transactionId}/payment-status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({ paymentStatus: 'RECEIVED' }),
    });
    assert(deadPaymentRouteRes.status === 404, 'Payment status endpoint completely removed (HTTP 404)');

    // Test 29: Review before completion rejected
    const earlyRevRes = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({ transactionId, rating: 5, comment: 'Great seller!' }),
    });
    assert(earlyRevRes.status === 400, 'Review before completion rejected (HTTP 400)');

    // Test 23: Confirmed transaction status transition
    const confRes = await fetch(`${BASE_URL}/transactions/${transactionId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({ transactionStatus: 'CONFIRMED' }),
    });
    assert(confRes.status === 200, 'Transaction status transitions to CONFIRMED (HTTP 200)');

    // Get initial buyer/seller trust scores
    const buyerBeforeRes = await fetch(`${BASE_URL}/users/profile`, {
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    const buyerBeforeScore = (await buyerBeforeRes.json()).user?.trustScore || 50;

    // Test 24 & 34: Complete transaction & Idempotent Trust Score increase (+5)
    const compRes = await fetch(`${BASE_URL}/transactions/${transactionId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenSeller}` },
      body: JSON.stringify({ transactionStatus: 'COMPLETED' }),
    });
    assert(compRes.status === 200, 'Transaction status transitions to COMPLETED (HTTP 200)');

    const buyerAfterRes = await fetch(`${BASE_URL}/users/profile`, {
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    const buyerAfter = (await buyerAfterRes.json()).user;
    assert(buyerAfter.trustScore === buyerBeforeScore + 5, 'Completed transaction increments trustScore (+5)');
    assert(buyerAfter.successfulDeals === 1, 'Completed transaction increments successfulDeals once (1)');

    // Test 35: Re-setting completed status does not double-count trust
    await fetch(`${BASE_URL}/transactions/${transactionId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenSeller}` },
      body: JSON.stringify({ transactionStatus: 'COMPLETED' }),
    });
    const buyerAfterDup = (await (await fetch(`${BASE_URL}/users/profile`, { headers: { Authorization: `Bearer ${tokenBuyer1}` } })).json()).user;
    assert(buyerAfterDup.trustScore === buyerAfter.trustScore, 'Re-processing completed transaction does not increment twice (idempotent)');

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

    // Test 27: Buyer can review seller after completed transaction
    const buyerRevRes = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({ transactionId, rating: 5, comment: 'Pristine MacBook, prompt cheque handoff!' }),
    });
    assert(buyerRevRes.status === 201, 'Buyer can review seller after completed transaction (HTTP 201)');

    // Test 30: Duplicate review rejected
    const dupRevRes = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({ transactionId, rating: 4 }),
    });
    assert(dupRevRes.status === 400, 'Duplicate review from same participant rejected (HTTP 400)');

    // Test 28: Seller can review buyer after completed transaction
    const sellerRevRes = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenSeller}` },
      body: JSON.stringify({ transactionId, rating: 5, comment: 'Excellent buyer, immediate payment clearance.' }),
    });
    assert(sellerRevRes.status === 201, 'Seller can review buyer after completed transaction (HTTP 201)');

    // Test: Scheduled auction cannot have transaction
    const schedStartDate = new Date(Date.now() + 60000).toISOString();
    const schedEndDate = new Date(Date.now() + 120000).toISOString();
    const schedAucRes = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenSeller}` },
      body: JSON.stringify({
        productId,
        title: `Scheduled Auction Test ${timestamp}`,
        description: 'Scheduled auction description',
        startingPrice: 10000,
        reservePrice: 20000,
        bidIncrement: 1000,
        startDate: schedStartDate,
        endDate: schedEndDate,
      }),
    });
    const schedAucId = (await schedAucRes.json()).auction?._id;
    await fetch(`${BASE_URL}/auctions/${schedAucId}/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSeller}` },
    });

    const schedTxRes = await fetch(`${BASE_URL}/admin/transactions/from-auction/${schedAucId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenAdmin}` },
    });
    assert(schedTxRes.status === 400, 'Cannot create transaction from SCHEDULED auction (HTTP 400)');

    // Test: Self-review rejected
    const selfRevRes = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer1}` },
      body: JSON.stringify({ transactionId, rating: 5, reviewee: buyer1Id }),
    });
    assert(selfRevRes.status === 400 || selfRevRes.status === 403, 'Self-review rejected (HTTP 400/403)');

    // Test: Cancelled transaction updates cancelledDeals and trustScore (-5)
    // Create another auction and transaction for cancellation test
    const prod2Res = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenSeller}` },
      body: JSON.stringify({
        title: `Camera for Cancel Deal ${timestamp}`,
        description: 'Camera for cancellation test',
        category: 'Electronics',
        condition: 'LIKE_NEW',
        location: 'Delhi, India',
        images: ['/uploads/products/camera.jpg'],
        startingPrice: 30000,
      }),
    });
    const prod2Id = (await prod2Res.json()).product?._id;
    await fetch(`${BASE_URL}/products/${prod2Id}/submit`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSeller}` },
    });
    await fetch(`${BASE_URL}/admin/products/${prod2Id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });

    const auc2Res = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenSeller}` },
      body: JSON.stringify({
        productId: prod2Id,
        title: `Camera Auction ${timestamp}`,
        description: 'Auction for deal cancellation',
        startingPrice: 30000,
        reservePrice: 30000,
        bidIncrement: 2000,
        startDate: new Date(Date.now() - 60000).toISOString(),
        endDate: new Date(Date.now() + 2000).toISOString(),
      }),
    });
    const auc2Id = (await auc2Res.json()).auction?._id;
    await fetch(`${BASE_URL}/auctions/${auc2Id}/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSeller}` },
    });

    // Buyer 2 bids
    await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer2}` },
      body: JSON.stringify({ auctionId: auc2Id, amount: 30000 }),
    });

    await new Promise((r) => setTimeout(r, 3000));
    await fetch(`${BASE_URL}/auctions/${auc2Id}`);

    const tx2Res = await fetch(`${BASE_URL}/admin/transactions/from-auction/${auc2Id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenAdmin}` },
    });
    const tx2Id = (await tx2Res.json()).transaction?._id;

    const buyer2Before = (await (await fetch(`${BASE_URL}/users/profile`, { headers: { Authorization: `Bearer ${tokenBuyer2}` } })).json()).user;
    const buyer2ScoreBefore = buyer2Before.trustScore;

    // Cancel deal
    const cancelRes = await fetch(`${BASE_URL}/transactions/${tx2Id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenBuyer2}` },
      body: JSON.stringify({ transactionStatus: 'CANCELLED' }),
    });
    assert(cancelRes.status === 200, 'Transaction status transitions to CANCELLED (HTTP 200)');

    const buyer2After = (await (await fetch(`${BASE_URL}/users/profile`, { headers: { Authorization: `Bearer ${tokenBuyer2}` } })).json()).user;
    assert(buyer2After.cancelledDeals === 1, 'Cancelled transaction increments cancelledDeals once (1)');
    assert(buyer2After.trustScore === Math.max(0, buyer2ScoreBefore - 5), 'Cancelled transaction decrements trustScore (-5)');

  } catch (error) {
    console.error('Fatal test execution error:', error);
    failed++;
  }

  console.log(`\n========================================`);
  console.log(`PHASE 6 TEST SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
};

runPhase6Tests();
