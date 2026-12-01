/**
 * Phase 5 Comprehensive Bidding System Integration & Security Tests
 */

const BASE_URL = 'http://localhost:5000/api';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`❌ FAIL: ${message}`);
    failed++;
  }
}

async function runTests() {
  console.log('=== PHASE 5 BIDDING SYSTEM INTEGRATION & SECURITY TESTS ===\n');

  try {
    const rand = Math.floor(Math.random() * 1000000);

    // 1. Register Seller A
    const sellerARes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Seller Alpha ${rand}`,
        email: `seller_a_${rand}@example.com`,
        password: 'password123',
        role: 'SELLER',
        phone: '9876543210',
      }),
    });
    const sellerAData = await sellerARes.json();
    const tokenSellerA = sellerAData.token;

    // 2. Register Seller B
    const sellerBRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Seller Beta ${rand}`,
        email: `seller_b_${rand}@example.com`,
        password: 'password123',
        role: 'SELLER',
        phone: '9876543211',
      }),
    });
    const sellerBData = await sellerBRes.json();
    const tokenSellerB = sellerBData.token;

    // 3. Register Buyer 1
    const buyer1Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Buyer One ${rand}`,
        email: `buyer_one_${rand}@example.com`,
        password: 'password123',
        role: 'BUYER',
        phone: '9876543220',
      }),
    });
    const buyer1Data = await buyer1Res.json();
    const tokenBuyer1 = buyer1Data.token;
    const buyer1Id = buyer1Data.user?.id || buyer1Data.user?._id;

    // 4. Register Buyer 2
    const buyer2Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Buyer Two ${rand}`,
        email: `buyer_two_${rand}@example.com`,
        password: 'password123',
        role: 'BUYER',
        phone: '9876543221',
      }),
    });
    const buyer2Data = await buyer2Res.json();
    const tokenBuyer2 = buyer2Data.token;

    // 5. Admin Login
    const adminRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@auction.com',
        password: 'Admin@12345',
      }),
    });
    const adminData = await adminRes.json();
    const tokenAdmin = adminData.token;

    // 6. Setup Products & Approved Auctions for Testing
    // Product 1: For Live Auction
    const prod1Res = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        title: `MacBook Pro M3 Max ${rand}`,
        description: 'Flagship laptop in mint condition with box.',
        category: 'Electronics',
        price: 200000,
        images: ['/uploads/products/macbook.jpg'],
        condition: 'NEW',
        brand: 'Apple',
        model: 'M3 Max 16-inch',
        location: 'Bengaluru, India',
      }),
    });
    const prod1 = (await prod1Res.json()).product;
    await fetch(`${BASE_URL}/products/${prod1._id}/submit`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });
    await fetch(`${BASE_URL}/admin/products/${prod1._id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });

    // Create Live Auction 1 (Starts 1 hour ago, Ends in 2 days, Starting: 5000, Increment: 500, Reserve: 8000)
    const liveStart = new Date(Date.now() - 3600 * 1000).toISOString();
    const liveEnd = new Date(Date.now() + 3600 * 48 * 1000).toISOString();

    const auc1Res = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        productId: prod1._id,
        title: `Live Bidding MacBook Event ${rand}`,
        description: 'Official bidding listing for Apple MacBook M3 Max.',
        startingPrice: 5000,
        bidIncrement: 500,
        reservePrice: 8000,
        startDate: liveStart,
        endDate: liveEnd,
      }),
    });
    const auc1 = (await auc1Res.json()).auction;
    await fetch(`${BASE_URL}/auctions/${auc1._id}/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });

    // Product 2: For Scheduled Auction
    const prod2Res = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        title: `Sony A7 IV Camera ${rand}`,
        description: 'Full-frame mirrorless camera.',
        category: 'Electronics',
        price: 180000,
        images: ['/uploads/products/camera.jpg'],
        condition: 'LIKE_NEW',
        location: 'Mumbai, India',
      }),
    });
    const prod2 = (await prod2Res.json()).product;
    await fetch(`${BASE_URL}/products/${prod2._id}/submit`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });
    await fetch(`${BASE_URL}/admin/products/${prod2._id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });

    const schedStart = new Date(Date.now() + 3600 * 24 * 1000).toISOString();
    const schedEnd = new Date(Date.now() + 3600 * 48 * 1000).toISOString();
    const auc2Res = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        productId: prod2._id,
        title: `Scheduled Camera Auction ${rand}`,
        description: 'Upcoming scheduled camera auction.',
        startingPrice: 10000,
        bidIncrement: 1000,
        startDate: schedStart,
        endDate: schedEnd,
      }),
    });
    const auc2 = (await auc2Res.json()).auction;
    await fetch(`${BASE_URL}/auctions/${auc2._id}/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });

    // -------------------------------------------------------------
    // Test 1: Unauthenticated bid -> 401
    // -------------------------------------------------------------
    const unauthBid = await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        auctionId: auc1._id,
        amount: 5000,
      }),
    });
    assert(unauthBid.status === 401, 'Unauthenticated bid rejected (HTTP 401)');

    // -------------------------------------------------------------
    // Test 2: Seller bid attempt -> 403
    // -------------------------------------------------------------
    const sellerBid = await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerB}`,
      },
      body: JSON.stringify({
        auctionId: auc1._id,
        amount: 5000,
      }),
    });
    assert(sellerBid.status === 403, 'Seller role bidding attempt rejected (HTTP 403)');

    // -------------------------------------------------------------
    // Test 3: Seller cannot bid on own auction -> 403
    // -------------------------------------------------------------
    const ownSellerBid = await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        auctionId: auc1._id,
        amount: 5000,
      }),
    });
    assert(ownSellerBid.status === 403, 'Seller bidding on own auction rejected (HTTP 403)');

    // -------------------------------------------------------------
    // Test 4: Scheduled auction bid rejected -> 400
    // -------------------------------------------------------------
    const schedBid = await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer1}`,
      },
      body: JSON.stringify({
        auctionId: auc2._id,
        amount: 10000,
      }),
    });
    assert(schedBid.status === 400, 'Bidding on SCHEDULED auction rejected (HTTP 400)');

    // -------------------------------------------------------------
    // Test 5: Non-existent / Invalid auction ID -> 404 / 400
    // -------------------------------------------------------------
    const invalidAucBid = await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer1}`,
      },
      body: JSON.stringify({
        auctionId: '65f0a1b2c3d4e5f6a7b8c9d0',
        amount: 5000,
      }),
    });
    assert(invalidAucBid.status === 404, 'Bidding on non-existent auction rejected (HTTP 404)');

    // -------------------------------------------------------------
    // Test 6: Bid below starting floor price rejected -> 400
    // -------------------------------------------------------------
    const belowStarting = await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer1}`,
      },
      body: JSON.stringify({
        auctionId: auc1._id,
        amount: 4500, // starting is 5000
      }),
    });
    assert(belowStarting.status === 400, 'Bid below starting price rejected (HTTP 400)');

    // -------------------------------------------------------------
    // Test 7: First valid bid accepted at startingPrice -> 201
    // -------------------------------------------------------------
    const firstBidRes = await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer1}`,
      },
      body: JSON.stringify({
        auctionId: auc1._id,
        amount: 5000,
        // Attempt to tamper security fields from body
        bidder: '65f0a1b2c3d4e5f6a7b8c9d0',
        status: 'WON',
        highestBid: '65f0a1b2c3d4e5f6a7b8c9d0',
        bidCount: 99,
      }),
    });
    const firstBidData = await firstBidRes.json();
    assert(firstBidRes.status === 201, 'First valid bid accepted at startingPrice (HTTP 201)');
    assert(firstBidData.bid?.status === 'WINNING', 'First bid initial status is WINNING');
    assert(firstBidData.bid?.bidder?._id === buyer1Id, 'Bidder ID derived securely from token (no tampering)');
    assert(firstBidData.auction?.highestBidAmount === 5000, 'Auction highestBidAmount updated to 5000');
    assert(firstBidData.auction?.bidCount === 1, 'Auction bidCount incremented to 1');
    const firstBidId = firstBidData.bid?._id;

    // -------------------------------------------------------------
    // Test 8: Bid below minimum increment rejected -> 400
    // Current is 5000, increment is 500 -> min required is 5500
    // -------------------------------------------------------------
    const belowIncrement = await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer2}`,
      },
      body: JSON.stringify({
        auctionId: auc1._id,
        amount: 5200, // less than 5500
      }),
    });
    assert(belowIncrement.status === 400, 'Bid below required increment rejected (HTTP 400)');

    // -------------------------------------------------------------
    // Test 9: Second valid bid accepted (Buyer 2 bids 5500)
    // -------------------------------------------------------------
    const secondBidRes = await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer2}`,
      },
      body: JSON.stringify({
        auctionId: auc1._id,
        amount: 5500,
      }),
    });
    const secondBidData = await secondBidRes.json();
    assert(secondBidRes.status === 201, 'Second valid bid with increment accepted (HTTP 201)');
    assert(secondBidData.bid?.status === 'WINNING', 'New highest bid status is WINNING');
    assert(secondBidData.auction?.highestBidAmount === 5500, 'Auction highestBidAmount updated to 5500');
    assert(secondBidData.auction?.bidCount === 2, 'Auction bidCount incremented to 2');
    const secondBidId = secondBidData.bid?._id;

    // -------------------------------------------------------------
    // Test 10: Verify previous highest bid is now OUTBID
    // -------------------------------------------------------------
    const prevBidCheck = await fetch(`${BASE_URL}/bids/${firstBidId}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    const prevBid = (await prevBidCheck.json()).bid;
    assert(prevBid?.status === 'OUTBID', 'Previous highest bid transitioned to OUTBID');

    // -------------------------------------------------------------
    // Test 11: Third bid by Buyer 1 to exceed reserve (Buyer 1 bids 8500)
    // -------------------------------------------------------------
    const thirdBidRes = await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer1}`,
      },
      body: JSON.stringify({
        auctionId: auc1._id,
        amount: 8500, // reserve was 8000
      }),
    });
    const thirdBidData = await thirdBidRes.json();
    assert(thirdBidRes.status === 201, 'Third bid exceeding reserve accepted (HTTP 201)');

    // -------------------------------------------------------------
    // Test 12: Buyer can view own bids
    // -------------------------------------------------------------
    const myBidsRes = await fetch(`${BASE_URL}/bids/my-bids`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    const myBidsData = await myBidsRes.json();
    assert(myBidsRes.status === 200, 'Buyer views own bids list (HTTP 200)');
    assert(myBidsData.bids?.length >= 2, 'Buyer receives their submitted bids');

    // -------------------------------------------------------------
    // Test 13: Buyer active bids endpoint
    // -------------------------------------------------------------
    const myActiveRes = await fetch(`${BASE_URL}/bids/my-bids/active`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    assert(myActiveRes.status === 200, 'Buyer views active bids on LIVE auctions (HTTP 200)');

    // -------------------------------------------------------------
    // Test 14: Buyer cannot view another buyer private bid directly
    // -------------------------------------------------------------
    const crossBuyerBid = await fetch(`${BASE_URL}/bids/${secondBidId}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    assert(crossBuyerBid.status === 403, 'Cross-buyer private bid inspection rejected (HTTP 403)');

    // -------------------------------------------------------------
    // Test 15: Seller can view bids on own auction
    // -------------------------------------------------------------
    const sellerAuctionBids = await fetch(`${BASE_URL}/bids/auction/${auc1._id}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });
    const sellerBidsData = await sellerAuctionBids.json();
    assert(sellerAuctionBids.status === 200, 'Seller views bids on own auction (HTTP 200)');
    assert(sellerBidsData.bids?.length === 3, 'Seller sees all 3 bids submitted on auction');

    // -------------------------------------------------------------
    // Test 16: Seller cannot view bids on another seller auction
    // -------------------------------------------------------------
    const crossSellerBids = await fetch(`${BASE_URL}/bids/auction/${auc1._id}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenSellerB}` },
    });
    assert(crossSellerBids.status === 403, 'Cross-seller auction bids access rejected (HTTP 403)');

    // -------------------------------------------------------------
    // Test 17: Admin can view all platform bids
    // -------------------------------------------------------------
    const adminBidsRes = await fetch(`${BASE_URL}/admin/bids`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    const adminBidsData = await adminBidsRes.json();
    assert(adminBidsRes.status === 200, 'Admin gets all platform bids (HTTP 200)');
    assert(adminBidsData.bids?.length >= 3, 'Admin receives bids across all platform auctions');

    // -------------------------------------------------------------
    // Test 18: Admin can view single bid audit
    // -------------------------------------------------------------
    const adminSingleBid = await fetch(`${BASE_URL}/admin/bids/${firstBidId}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    assert(adminSingleBid.status === 200, 'Admin audits single bid by ID (HTTP 200)');

    // -------------------------------------------------------------
    // Test 19: Admin can view auction bids
    // -------------------------------------------------------------
    const adminAucBids = await fetch(`${BASE_URL}/admin/auctions/${auc1._id}/bids`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    assert(adminAucBids.status === 200, 'Admin audits bids for specific auction (HTTP 200)');

    // -------------------------------------------------------------
    // Test 20: Auction End Winner Determination (Reserve Met -> WON / LOST)
    // -------------------------------------------------------------
    // Product 3: Won Auction Test
    const prod3Res = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        title: `Gaming Rig RTX 4090 ${rand}`,
        description: 'High end custom gaming PC with liquid cooling.',
        category: 'Electronics',
        price: 300000,
        images: ['/uploads/products/rig.jpg'],
        condition: 'NEW',
        location: 'Delhi, India',
      }),
    });
    const prod3 = (await prod3Res.json()).product;
    await fetch(`${BASE_URL}/products/${prod3._id}/submit`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });
    await fetch(`${BASE_URL}/admin/products/${prod3._id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });

    const endSoonStart = new Date(Date.now() - 3600 * 2000).toISOString();
    const endSoonEnd = new Date(Date.now() + 2000).toISOString(); // ends in 2 seconds

    const auc3Res = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        productId: prod3._id,
        title: `Ending Soon Rig Auction ${rand}`,
        description: 'Short testing auction for winner determination.',
        startingPrice: 20000,
        bidIncrement: 1000,
        reservePrice: 25000,
        startDate: endSoonStart,
        endDate: endSoonEnd,
      }),
    });
    const auc3 = (await auc3Res.json()).auction;
    await fetch(`${BASE_URL}/auctions/${auc3._id}/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });

    // Buyer 2 bids 22000
    await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer2}`,
      },
      body: JSON.stringify({ auctionId: auc3._id, amount: 22000 }),
    });

    // Buyer 1 bids 26000 (exceeds reserve 25000)
    const winningBidSubmit = await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer1}`,
      },
      body: JSON.stringify({ auctionId: auc3._id, amount: 26000 }),
    });
    const winningBidObj = (await winningBidSubmit.json()).bid;

    // Wait 3 seconds for auction end time to pass
    await new Promise((r) => setTimeout(r, 3000));

    // Call GET auction to trigger syncAuctionStatus to ENDED and resolve winner
    const endedAucRes = await fetch(`${BASE_URL}/auctions/${auc3._id}`);
    const endedAuc = (await endedAucRes.json()).auction;
    assert(endedAuc?.status === 'ENDED', 'Auction transitioned to ENDED status');

    // Check winning bid is WON
    const wonBidCheck = await fetch(`${BASE_URL}/bids/${winningBidObj._id}`, {
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    const wonBid = (await wonBidCheck.json()).bid;
    assert(wonBid?.status === 'WON', 'Highest bidder status transitioned to WON when reserve is met');

    // Check won bids endpoint for buyer 1
    const myWonRes = await fetch(`${BASE_URL}/bids/my-bids/won`, {
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    const myWonData = await myWonRes.json();
    assert(myWonData.bids?.some((b) => b._id === winningBidObj._id), 'Buyer receives winning bid in /my-bids/won');

    // -------------------------------------------------------------
    // Test 21: Reserve Not Met Auction Resolution
    // -------------------------------------------------------------
    const prod4Res = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        title: `Vintage Watch Omega ${rand}`,
        description: 'Rare luxury timepiece in stainless steel.',
        category: 'Fashion',
        price: 500000,
        images: ['/uploads/products/watch.jpg'],
        condition: 'GOOD',
        location: 'Kolkata, India',
      }),
    });
    const prod4 = (await prod4Res.json()).product;
    await fetch(`${BASE_URL}/products/${prod4._id}/submit`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });
    await fetch(`${BASE_URL}/admin/products/${prod4._id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });

    const auc4Res = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        productId: prod4._id,
        title: `Reserve Not Met Watch ${rand}`,
        description: 'Auction where bids fall short of reserve floor.',
        startingPrice: 50000,
        bidIncrement: 5000,
        reservePrice: 150000, // high reserve
        startDate: new Date(Date.now() - 3600 * 2000).toISOString(),
        endDate: new Date(Date.now() + 2000).toISOString(),
      }),
    });
    const auc4 = (await auc4Res.json()).auction;
    await fetch(`${BASE_URL}/auctions/${auc4._id}/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });

    // Buyer 1 places bid of 50000 (below reserve 150000)
    const reserveBidSubmit = await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer1}`,
      },
      body: JSON.stringify({ auctionId: auc4._id, amount: 50000 }),
    });
    const reserveBidObj = (await reserveBidSubmit.json()).bid;

    await new Promise((r) => setTimeout(r, 3000));

    // Trigger sync
    await fetch(`${BASE_URL}/auctions/${auc4._id}`);

    const reserveBidCheck = await fetch(`${BASE_URL}/bids/${reserveBidObj._id}`, {
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    const reserveBidResult = (await reserveBidCheck.json()).bid;
    assert(reserveBidResult?.status === 'RESERVE_NOT_MET', 'Highest bid marked RESERVE_NOT_MET when below reserve floor');

    // -------------------------------------------------------------
    // Test 22: Bidding on ENDED auction rejected -> 400
    // -------------------------------------------------------------
    const endedBidAttempt = await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer2}`,
      },
      body: JSON.stringify({ auctionId: auc3._id, amount: 30000 }),
    });
    assert(endedBidAttempt.status === 400, 'Bidding on ENDED auction rejected (HTTP 400)');

  } catch (err) {
    console.error('Fatal test exception:', err);
    failed++;
  }

  console.log('\n========================================');
  console.log(`PHASE 5 TEST SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log('========================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
