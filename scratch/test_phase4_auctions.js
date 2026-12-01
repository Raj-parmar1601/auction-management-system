/**
 * Phase 4 Comprehensive Automated Test Suite
 * Tests Auction Management, Time-based Statuses, Security Boundaries, and API Endpoints.
 */

const BASE_URL = 'http://localhost:5000/api';

const runTests = async () => {
  console.log('=== PHASE 4 AUCTION MANAGEMENT INTEGRATION & SECURITY TESTS ===\n');

  let passed = 0;
  let failed = 0;

  const assert = (condition, testName, details = '') => {
    if (condition) {
      console.log(`✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${testName}`);
      if (details) console.error(`   Details: ${details}`);
      failed++;
    }
  };

  const rand = Math.floor(Math.random() * 100000);

  try {
    // 1. Register Seller A
    const sellerARes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Seller Alpha ${rand}`,
        email: `seller_a_${rand}@example.com`,
        password: 'password123',
        role: 'SELLER',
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
      }),
    });
    const sellerBData = await sellerBRes.json();
    const tokenSellerB = sellerBData.token;

    // 3. Register Buyer
    const buyerRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Buyer Charlie ${rand}`,
        email: `buyer_${rand}@example.com`,
        password: 'password123',
        role: 'BUYER',
      }),
    });
    const buyerData = await buyerRes.json();
    const tokenBuyer = buyerData.token;

    // 4. Admin Login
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

    // 5. Seller A creates Product 1 (Approved) and Product 2 (Pending)
    const prod1Res = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        title: `Sony PS5 Console ${rand}`,
        description: 'Brand new unopened Sony PS5 console disc edition.',
        category: 'Electronics',
        condition: 'NEW',
        location: 'Mumbai, Maharashtra',
        images: ['/uploads/products/sample1.jpg'],
      }),
    });
    const prod1 = (await prod1Res.json()).product;

    // Submit and Approve Prod 1
    await fetch(`${BASE_URL}/products/${prod1._id}/submit`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });
    await fetch(`${BASE_URL}/admin/products/${prod1._id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });

    // Product 2 remains PENDING_APPROVAL
    const prod2Res = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        title: `Vintage Watch ${rand}`,
        description: 'Classic mechanical vintage wrist watch.',
        category: 'Collectibles',
        condition: 'GOOD',
        location: 'Delhi, India',
        images: ['/uploads/products/sample2.jpg'],
      }),
    });
    const prod2 = (await prod2Res.json()).product;
    await fetch(`${BASE_URL}/products/${prod2._id}/submit`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });

    // Test 1: Seller creates auction draft with approved product (HTTP 201)
    const startDate = new Date();
    startDate.setDate(startDate.getDate() + 2); // 2 days future
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + 5); // 5 days future

    const createAucRes = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        productId: prod1._id,
        title: `Exclusive PS5 Auction ${rand}`,
        description: 'Rare opportunity to bid on brand new PS5 console.',
        startingPrice: 35000,
        reservePrice: 42000,
        bidIncrement: 1000,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      }),
    });
    const createAucData = await createAucRes.json();
    if (createAucRes.status !== 201) {
      console.log('CREATE AUCTION FAILED:', createAucRes.status, createAucData);
    }
    assert(createAucRes.status === 201, 'Seller creates auction with approved product (HTTP 201)');
    assert(createAucData.auction?.status === 'DRAFT', 'Created auction initial status is DRAFT');
    assert(createAucData.auction?.isPublished === false, 'Created auction isPublished is false');

    const auctionId1 = createAucData.auction?._id;

    // Test 2: Unauthenticated auction creation blocked (HTTP 401)
    const unauthRes = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: prod1._id,
        title: 'Unauthorized Auction',
        description: 'Should be rejected',
        startingPrice: 1000,
        bidIncrement: 100,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      }),
    });
    assert(unauthRes.status === 401, 'Unauthenticated auction creation rejected (HTTP 401)');

    // Test 3: Buyer auction creation blocked (HTTP 403)
    const buyerCreateRes = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer}`,
      },
      body: JSON.stringify({
        productId: prod1._id,
        title: 'Buyer Auction Attempt',
        description: 'Buyer is not allowed to create auctions',
        startingPrice: 1000,
        bidIncrement: 100,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      }),
    });
    assert(buyerCreateRes.status === 403, 'Buyer auction creation rejected (HTTP 403)');

    // Test 4: Seller B creates auction for Seller A product blocked (HTTP 403)
    const crossSellerRes = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerB}`,
      },
      body: JSON.stringify({
        productId: prod1._id,
        title: 'Hijack Auction Attempt',
        description: 'Attempting to auction someone elses product',
        startingPrice: 1000,
        bidIncrement: 100,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      }),
    });
    assert(crossSellerRes.status === 403, 'Seller creating auction for another sellers product rejected (HTTP 403)');

    // Test 5: Seller creates auction for PENDING product rejected (HTTP 400)
    const pendingAucRes = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        productId: prod2._id,
        title: 'Pending Product Auction',
        description: 'Product is not approved yet',
        startingPrice: 5000,
        bidIncrement: 500,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      }),
    });
    assert(pendingAucRes.status === 400, 'Seller creating auction for unapproved product rejected (HTTP 400)');

    // Test 6: Invalid starting price <= 0 rejected (HTTP 400)
    const badPriceRes = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        productId: prod1._id,
        title: 'Bad Starting Price',
        description: 'Zero price is invalid',
        startingPrice: 0,
        bidIncrement: 500,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      }),
    });
    assert(badPriceRes.status === 400, 'Invalid starting price <= 0 rejected (HTTP 400)');

    // Test 7: Invalid reserve price < starting price rejected (HTTP 400)
    const badReserveRes = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        productId: prod1._id,
        title: 'Bad Reserve Price',
        description: 'Reserve lower than starting price is invalid',
        startingPrice: 10000,
        reservePrice: 5000,
        bidIncrement: 500,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      }),
    });
    assert(badReserveRes.status === 400, 'Invalid reserve price < starting price rejected (HTTP 400)');

    // Test 8: Invalid bid increment <= 0 rejected (HTTP 400)
    const badIncRes = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        productId: prod1._id,
        title: 'Bad Bid Increment',
        description: 'Increment zero is invalid',
        startingPrice: 10000,
        bidIncrement: 0,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      }),
    });
    assert(badIncRes.status === 400, 'Invalid bid increment <= 0 rejected (HTTP 400)');

    // Test 9: End date before start date rejected (HTTP 400)
    const badDatesRes = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        productId: prod1._id,
        title: 'Bad Date Range',
        description: 'End date is earlier than start date',
        startingPrice: 10000,
        bidIncrement: 500,
        startDate: endDate.toISOString(),
        endDate: startDate.toISOString(),
      }),
    });
    assert(badDatesRes.status === 400, 'End date before start date rejected (HTTP 400)');

    // Test 10: Product duplicate active auction rejected (HTTP 400)
    const dupAucRes = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        productId: prod1._id,
        title: 'Duplicate Auction Attempt',
        description: 'Cannot have two active auctions for same product',
        startingPrice: 40000,
        bidIncrement: 1000,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      }),
    });
    assert(dupAucRes.status === 400, 'Duplicate active auction for same product rejected (HTTP 400)');

    // Test 11: Seller gets own auctions (HTTP 200)
    const myAucRes = await fetch(`${BASE_URL}/auctions/my-auctions`, {
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });
    const myAucData = await myAucRes.json();
    assert(myAucRes.status === 200, 'Seller gets own auctions (HTTP 200)');
    assert(myAucData.auctions?.length >= 1, 'Seller receives their created auction');

    // Test 12: Seller updates own draft auction (HTTP 200)
    const updateRes = await fetch(`${BASE_URL}/auctions/${auctionId1}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        title: `Updated Title PS5 ${rand}`,
        startingPrice: 36000,
      }),
    });
    const updateData = await updateRes.json();
    assert(updateRes.status === 200, 'Seller updates own draft auction (HTTP 200)');
    assert(updateData.auction?.startingPrice === 36000, 'Updated starting price persisted');

    // Test 13: Buyer cannot see DRAFT auction (HTTP 404)
    const buyerDraftRes = await fetch(`${BASE_URL}/auctions/${auctionId1}`, {
      headers: { Authorization: `Bearer ${tokenBuyer}` },
    });
    assert(buyerDraftRes.status === 404, 'Buyer blocked from viewing DRAFT auction (HTTP 404)');

    // Test 14: Seller publishes auction (Status becomes SCHEDULED)
    const pubRes = await fetch(`${BASE_URL}/auctions/${auctionId1}/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });
    const pubData = await pubRes.json();
    assert(pubRes.status === 200, 'Seller publishes auction (HTTP 200)');
    assert(pubData.auction?.status === 'SCHEDULED', 'Published auction status is SCHEDULED');
    assert(pubData.auction?.isPublished === true, 'Published auction isPublished is true');

    // Test 15: Buyer can now view SCHEDULED auction (HTTP 200)
    const buyerViewRes = await fetch(`${BASE_URL}/auctions/${auctionId1}`, {
      headers: { Authorization: `Bearer ${tokenBuyer}` },
    });
    const buyerViewData = await buyerViewRes.json();
    assert(buyerViewRes.status === 200, 'Buyer can view published SCHEDULED auction (HTTP 200)');
    assert(buyerViewData.auction?.seller?.trustScore === 50, 'Buyer sees seller trust score');
    assert(!buyerViewData.auction?.seller?.password, 'Seller password redacted from public view');
    assert(!buyerViewData.auction?.seller?.email, 'Seller private email redacted from public view');

    // Test 16: Public marketplace returns published auction
    const publicCatRes = await fetch(`${BASE_URL}/auctions`);
    const publicCatData = await publicCatRes.json();
    assert(publicCatRes.status === 200, 'Public marketplace returns auctions (HTTP 200)');
    const inCatalog = publicCatData.auctions?.some((a) => a._id === auctionId1);
    assert(inCatalog, 'Published auction is present in public catalog');

    // Test 17: Keyword Search
    const searchRes = await fetch(`${BASE_URL}/auctions?search=PS5`);
    const searchData = await searchRes.json();
    assert(searchRes.status === 200, 'Search auctions by keyword (HTTP 200)');
    assert(searchData.auctions?.length > 0, 'Keyword search matches created PS5 auction');

    // Test 18: Category Filter
    const catRes = await fetch(`${BASE_URL}/auctions?category=Electronics`);
    const catData = await catRes.json();
    assert(catRes.status === 200, 'Category filter works (HTTP 200)');
    const allElectronics = catData.auctions?.every((a) => a.product?.category === 'Electronics');
    assert(allElectronics, 'All returned items belong to filtered category');

    // Test 19: Sorting by starting price high to low
    const sortRes = await fetch(`${BASE_URL}/auctions?sort=startingPriceHigh`);
    assert(sortRes.status === 200, 'Sort parameter accepted (HTTP 200)');

    // Test 20: Seller cancels scheduled auction
    const cancelRes = await fetch(`${BASE_URL}/auctions/${auctionId1}/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });
    assert(cancelRes.status === 200, 'Seller cancels scheduled auction (HTTP 200)');

    // Test 21: Buyer cannot see CANCELLED auction (HTTP 404)
    const buyerCancelledRes = await fetch(`${BASE_URL}/auctions/${auctionId1}`, {
      headers: { Authorization: `Bearer ${tokenBuyer}` },
    });
    assert(buyerCancelledRes.status === 404, 'Buyer blocked from viewing CANCELLED auction (HTTP 404)');

    // Test 22: Seller deletes CANCELLED auction (HTTP 200)
    const deleteRes = await fetch(`${BASE_URL}/auctions/${auctionId1}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });
    assert(deleteRes.status === 200, 'Seller deletes CANCELLED auction (HTTP 200)');

    // ----------------------------------------------------
    // Create LIVE auction test (startDate in past, endDate in future)
    // ----------------------------------------------------
    const liveStart = new Date(Date.now() - 3600 * 1000); // 1 hour ago
    const liveEnd = new Date(Date.now() + 3600 * 48 * 1000); // 2 days future

    const createLiveRes = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        productId: prod1._id,
        title: `Live PS5 Gaming Event ${rand}`,
        description: 'Active live bidding opportunity.',
        startingPrice: 38000,
        bidIncrement: 500,
        startDate: liveStart.toISOString(),
        endDate: liveEnd.toISOString(),
      }),
    });
    const liveAuc = (await createLiveRes.json()).auction;

    // Publish -> status becomes LIVE immediately
    const pubLiveRes = await fetch(`${BASE_URL}/auctions/${liveAuc._id}/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });
    const pubLiveData = await pubLiveRes.json();
    assert(pubLiveData.auction?.status === 'LIVE', 'Auction with past startDate auto-resolves to LIVE on publish');

    // Test 23: Seller cannot cancel LIVE auction
    const cancelLiveRes = await fetch(`${BASE_URL}/auctions/${liveAuc._id}/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });
    assert(cancelLiveRes.status === 400, 'Seller cannot cancel LIVE auction (HTTP 400)');

    // Test 24: Seller cannot edit LIVE auction
    const editLiveRes = await fetch(`${BASE_URL}/auctions/${liveAuc._id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({ startingPrice: 20000 }),
    });
    assert(editLiveRes.status === 400, 'Seller cannot edit LIVE auction pricing (HTTP 400)');

    // Test 25: Seller cannot delete LIVE auction
    const deleteLiveRes = await fetch(`${BASE_URL}/auctions/${liveAuc._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });
    assert(deleteLiveRes.status === 400, 'Seller cannot delete LIVE auction (HTTP 400)');

    // ----------------------------------------------------
    // Admin Auction Governance Tests
    // ----------------------------------------------------
    // Test 26: Admin gets all platform auctions (HTTP 200)
    const adminAuctionsRes = await fetch(`${BASE_URL}/admin/auctions`, {
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    const adminAuctionsData = await adminAuctionsRes.json();
    assert(adminAuctionsRes.status === 200, 'Admin gets all platform auctions (HTTP 200)');
    assert(adminAuctionsData.auctions?.length > 0, 'Admin receives auction records with seller details');

    // Test 27: Admin views auction audit by ID (HTTP 200)
    const adminAuditRes = await fetch(`${BASE_URL}/admin/auctions/${liveAuc._id}`, {
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    assert(adminAuditRes.status === 200, 'Admin views auction audit by ID (HTTP 200)');

    // Test 28: Admin cancels live auction for moderation (HTTP 200)
    const adminCancelRes = await fetch(`${BASE_URL}/admin/auctions/${liveAuc._id}/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    assert(adminCancelRes.status === 200, 'Admin cancels auction for moderation (HTTP 200)');

    // Test 29: Seller cannot access admin auction routes (HTTP 403)
    const sellerAdminAccess = await fetch(`${BASE_URL}/admin/auctions`, {
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });
    assert(sellerAdminAccess.status === 403, 'Seller access to admin auction routes blocked (HTTP 403)');

    // Test 30: Buyer cannot modify auction (HTTP 403)
    const buyerModRes = await fetch(`${BASE_URL}/auctions/${liveAuc._id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer}`,
      },
      body: JSON.stringify({ title: 'Hacked' }),
    });
    assert(buyerModRes.status === 403, 'Buyer cannot modify auction (HTTP 403)');

    // Test 31: Buyer cannot publish auction (HTTP 403)
    const buyerPubRes = await fetch(`${BASE_URL}/auctions/${liveAuc._id}/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenBuyer}` },
    });
    assert(buyerPubRes.status === 403, 'Buyer cannot publish auction (HTTP 403)');

    // Test 32: Buyer cannot cancel auction (HTTP 403)
    const buyerCancelRes = await fetch(`${BASE_URL}/auctions/${liveAuc._id}/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenBuyer}` },
    });
    assert(buyerCancelRes.status === 403, 'Buyer cannot cancel auction (HTTP 403)');

    // Test 33: Pagination validation
    const pageRes = await fetch(`${BASE_URL}/auctions?page=1&limit=2`);
    const pageData = await pageRes.json();
    assert(pageRes.status === 200, 'Public auction pagination (HTTP 200)');
    assert(pageData.pagination?.limit === 2, 'Limit parameter honored in pagination response');

    // Test 34: View count increments on detail view
    // Create new scheduled auction to test view count
    const vStart = new Date(Date.now() + 3600 * 24 * 1000);
    const vEnd = new Date(Date.now() + 3600 * 72 * 1000);
    const createVRes = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        productId: prod1._id,
        title: `View Count Test Auction ${rand}`,
        description: 'Testing view count increment logic.',
        startingPrice: 15000,
        bidIncrement: 500,
        startDate: vStart.toISOString(),
        endDate: vEnd.toISOString(),
      }),
    });
    const vAuc = (await createVRes.json()).auction;
    await fetch(`${BASE_URL}/auctions/${vAuc._id}/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });

    // Buyer views auction 1st time
    await fetch(`${BASE_URL}/auctions/${vAuc._id}`, {
      headers: { Authorization: `Bearer ${tokenBuyer}` },
    });
    // Buyer views auction 2nd time
    const v2Res = await fetch(`${BASE_URL}/auctions/${vAuc._id}`, {
      headers: { Authorization: `Bearer ${tokenBuyer}` },
    });
    const v2Data = await v2Res.json();
    assert(v2Data.auction?.viewCount >= 2, 'Auction view count increments on public view');

    console.log(`\n========================================`);
    console.log(`PHASE 4 TEST SUMMARY: ${passed} PASSED | ${failed} FAILED`);
    console.log(`========================================\n`);

    if (failed > 0) {
      process.exit(1);
    }
  } catch (error) {
    console.error('Test execution exception:', error);
    process.exit(1);
  }
};

runTests();
