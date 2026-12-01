/**
 * Phase 10 + 11 — Comprehensive Automated Test Suite
 * Advanced Marketplace + Admin Analytics Integration, Security, and Compliance Tests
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

async function runTests() {
  console.log('=== PHASE 10 + PHASE 11 AUTOMATED TEST SUITE ===\n');

  try {
    const rand = Math.floor(Math.random() * 1000000);

    // 1. Setup Auth
    // High-Trust Seller
    const sellerRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Seller Ten ${rand}`,
        email: `seller_ten_${rand}@example.com`,
        password: 'password123',
        role: 'SELLER',
        phone: '9876543210',
      }),
    });
    const sellerData = await sellerRes.json();
    const tokenSeller = sellerData.token;
    const sellerId = sellerData.user?.id || sellerData.user?._id;

    // Buyer
    const buyerRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Buyer Ten ${rand}`,
        email: `buyer_ten_${rand}@example.com`,
        password: 'password123',
        role: 'BUYER',
        phone: '9876543211',
      }),
    });
    const buyerData = await buyerRes.json();
    const tokenBuyer = buyerData.token;

    // Admin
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

    // Create & Approve 2 Products with varied attributes
    // Product 1: Electronics Laptop
    const p1Res = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSeller}`,
      },
      body: JSON.stringify({
        title: `MacBook Pro M3 Max ${rand}`,
        description: 'Flagship Apple silicon powerhouse for creative professionals.',
        category: 'Electronics',
        subCategory: 'Laptops',
        condition: 'LIKE_NEW',
        brand: 'Apple',
        model: 'MacBook Pro 16',
        year: 2024,
        location: 'Bengaluru, Karnataka',
        images: ['/uploads/products/macbook.jpg'],
      }),
    });
    const prod1 = (await p1Res.json()).product;
    await fetch(`${BASE_URL}/products/${prod1._id}/submit`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSeller}` },
    });
    await fetch(`${BASE_URL}/admin/products/${prod1._id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });

    // Product 2: Vehicles Luxury Sedan
    const p2Res = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSeller}`,
      },
      body: JSON.stringify({
        title: `BMW M3 Competition Sedan ${rand}`,
        description: 'High performance sports sedan with carbon fiber trim.',
        category: 'Vehicles',
        subCategory: 'Sedans',
        condition: 'NEW',
        brand: 'BMW',
        model: 'M3 Competition',
        year: 2025,
        location: 'Mumbai, Maharashtra',
        images: ['/uploads/products/bmw.jpg'],
      }),
    });
    const prod2 = (await p2Res.json()).product;
    await fetch(`${BASE_URL}/products/${prod2._id}/submit`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSeller}` },
    });
    await fetch(`${BASE_URL}/admin/products/${prod2._id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });

    // Create 2 Published Auctions
    const now = Date.now();
    const liveStart = new Date(now - 3600 * 1000).toISOString();
    const liveEnd = new Date(now + 3600 * 48 * 1000).toISOString();

    // Auction 1 (Electronics, Live, Starting Price 150,000)
    const a1Res = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSeller}`,
      },
      body: JSON.stringify({
        productId: prod1._id,
        title: `Apple MacBook M3 Max Live Auction ${rand}`,
        description: 'Live bidding event for MacBook Pro M3.',
        startingPrice: 150000,
        bidIncrement: 5000,
        reservePrice: 180000,
        startDate: liveStart,
        endDate: liveEnd,
      }),
    });
    const auc1 = (await a1Res.json()).auction;
    await fetch(`${BASE_URL}/auctions/${auc1._id}/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSeller}` },
    });

    // Auction 2 (Vehicles, Scheduled, Starting Price 5,000,000)
    const schedStart = new Date(now + 3600 * 24 * 1000).toISOString();
    const schedEnd = new Date(now + 3600 * 72 * 1000).toISOString();
    const a2Res = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSeller}`,
      },
      body: JSON.stringify({
        productId: prod2._id,
        title: `BMW M3 Luxury Auction Event ${rand}`,
        description: 'Scheduled luxury automotive bidding event.',
        startingPrice: 5000000,
        bidIncrement: 50000,
        reservePrice: 5500000,
        startDate: schedStart,
        endDate: schedEnd,
      }),
    });
    const auc2 = (await a2Res.json()).auction;
    await fetch(`${BASE_URL}/auctions/${auc2._id}/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSeller}` },
    });

    // -------------------------------------------------------------
    // PART A: PHASE 10 ADVANCED MARKETPLACE TESTS (1-14)
    // -------------------------------------------------------------
    console.log('--- PART A: ADVANCED MARKETPLACE TESTS ---');

    // Test 1: Search by product title, brand, or model
    const searchRes = await fetch(`${BASE_URL}/auctions?search=MacBook`);
    const searchData = await searchRes.json();
    assert(searchRes.status === 200, 'Search endpoint returns HTTP 200');
    assert(
      searchData.auctions.some((a) => a._id === auc1._id),
      'Search matches product title/brand "MacBook"'
    );

    // Test 2: Category Filter
    const catRes = await fetch(`${BASE_URL}/auctions?category=Vehicles`);
    const catData = await catRes.json();
    assert(catRes.status === 200, 'Category filter returns HTTP 200');
    assert(
      catData.auctions.every((a) => a.product?.category === 'Vehicles'),
      'Category filter strictly returns only "Vehicles" auctions'
    );
    assert(
      catData.auctions.some((a) => a._id === auc2._id),
      'Vehicles category includes BMW auction'
    );

    // Test 3: Subcategory Filter
    const subCatRes = await fetch(`${BASE_URL}/auctions?subCategory=Laptops`);
    const subCatData = await subCatRes.json();
    assert(subCatRes.status === 200, 'Subcategory filter returns HTTP 200');
    assert(
      subCatData.auctions.every((a) => a.product?.subCategory?.toLowerCase() === 'laptops'),
      'Subcategory filter strictly returns only "Laptops"'
    );

    // Test 4: Condition Filter
    const condRes = await fetch(`${BASE_URL}/auctions?condition=LIKE_NEW`);
    const condData = await condRes.json();
    assert(condRes.status === 200, 'Condition filter returns HTTP 200');
    assert(
      condData.auctions.every((a) => a.product?.condition === 'LIKE_NEW'),
      'Condition filter strictly returns only "LIKE_NEW" products'
    );

    // Test 5: Status Filter (LIVE vs SCHEDULED)
    const liveRes = await fetch(`${BASE_URL}/auctions?status=LIVE`);
    const liveData = await liveRes.json();
    assert(liveRes.status === 200, 'Status filter returns HTTP 200');
    assert(
      liveData.auctions.every((a) => a.status === 'LIVE'),
      'Status filter strictly returns only LIVE auctions'
    );

    // Test 6: Price Range Filter (minPrice & maxPrice)
    const priceRes = await fetch(`${BASE_URL}/auctions?minPrice=100000&maxPrice=200000`);
    const priceData = await priceRes.json();
    assert(priceRes.status === 200, 'Price range filter returns HTTP 200');
    assert(
      priceData.auctions.some((a) => a._id === auc1._id),
      'MacBook auction (150,000) is included in [100k - 200k] range'
    );
    assert(
      !priceData.auctions.some((a) => a._id === auc2._id),
      'BMW auction (5,000,000) is excluded from [100k - 200k] range'
    );

    // Test 7: Location Filter
    const locRes = await fetch(`${BASE_URL}/auctions?location=Bengaluru`);
    const locData = await locRes.json();
    assert(locRes.status === 200, 'Location filter returns HTTP 200');
    assert(
      locData.auctions.every((a) => a.product?.location?.toLowerCase().includes('bengaluru')),
      'Location filter returns auctions located in Bengaluru'
    );

    // Test 8: Seller Trust Filter
    const trustRes = await fetch(`${BASE_URL}/auctions?minTrust=50`);
    const trustData = await trustRes.json();
    assert(trustRes.status === 200, 'Seller trust filter returns HTTP 200');
    assert(
      trustData.auctions.every((a) => a.seller?.trustScore >= 50),
      'Seller trust filter ensures all sellers have trustScore >= 50'
    );

    // Test 9: Seller Rating Filter
    const ratingRes = await fetch(`${BASE_URL}/auctions?minRating=4.0`);
    const ratingData = await ratingRes.json();
    assert(ratingRes.status === 200, 'Seller rating filter returns HTTP 200');
    assert(
      ratingData.auctions.every((a) => a.seller?.averageRating >= 4.0),
      'Seller rating filter ensures averageRating >= 4.0'
    );

    // Test 10: Sorting (Price: Low to High & Price: High to Low)
    const sortAscRes = await fetch(`${BASE_URL}/auctions?sort=priceAsc`);
    const sortAscData = await sortAscRes.json();
    assert(sortAscRes.status === 200, 'Price ascending sort returns HTTP 200');
    if (sortAscData.auctions.length >= 2) {
      assert(
        sortAscData.auctions[0].startingPrice <= sortAscData.auctions[1].startingPrice,
        'Auctions sorted by startingPrice in ascending order'
      );
    }

    const sortDescRes = await fetch(`${BASE_URL}/auctions?sort=priceDesc`);
    const sortDescData = await sortDescRes.json();
    assert(sortDescRes.status === 200, 'Price descending sort returns HTTP 200');
    if (sortDescData.auctions.length >= 2) {
      assert(
        sortDescData.auctions[0].startingPrice >= sortDescData.auctions[1].startingPrice,
        'Auctions sorted by startingPrice in descending order'
      );
    }

    // Test 11: Pagination Metadata
    const pageRes = await fetch(`${BASE_URL}/auctions?page=1&limit=2`);
    const pageData = await pageRes.json();
    assert(pageRes.status === 200, 'Pagination query returns HTTP 200');
    assert(pageData.pagination?.page === 1, 'Pagination reflects current page');
    assert(pageData.pagination?.limit === 2, 'Pagination limit parameter respected');
    assert(typeof pageData.pagination?.total === 'number', 'Pagination returns total count');
    assert(typeof pageData.pagination?.totalPages === 'number', 'Pagination returns totalPages');

    // Test 12: Invalid Filter Validation
    const invalidStatusRes = await fetch(`${BASE_URL}/auctions?status=DRAFT`);
    assert(invalidStatusRes.status === 400, 'Requesting DRAFT status in public marketplace rejected (HTTP 400)');

    const invalidPriceRangeRes = await fetch(`${BASE_URL}/auctions?minPrice=500000&maxPrice=100000`);
    assert(invalidPriceRangeRes.status === 400, 'minPrice > maxPrice rejected (HTTP 400)');

    const negativePriceRes = await fetch(`${BASE_URL}/auctions?minPrice=-50`);
    assert(negativePriceRes.status === 400, 'Negative price rejected (HTTP 400)');

    const invalidSortRes = await fetch(`${BASE_URL}/auctions?sort=injectedField;dropTable`);
    assert(invalidSortRes.status === 400, 'Unsafe arbitrary sort key rejected (HTTP 400)');

    // Test 13: Public Marketplace Security (DRAFT & CANCELLED are hidden)
    // Create new Product & Draft Auction
    const pDraftRes = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSeller}`,
      },
      body: JSON.stringify({
        title: `Draft Camera Product ${rand}`,
        description: 'Product for draft auction testing.',
        category: 'Electronics',
        condition: 'NEW',
        location: 'Kolkata, India',
        images: ['/uploads/products/draft.jpg'],
      }),
    });
    const prodDraft = (await pDraftRes.json()).product;
    await fetch(`${BASE_URL}/products/${prodDraft._id}/submit`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSeller}` },
    });
    await fetch(`${BASE_URL}/admin/products/${prodDraft._id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });

    const draftRes = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSeller}`,
      },
      body: JSON.stringify({
        productId: prodDraft._id,
        title: `Draft Unapproved Auction ${rand}`,
        description: 'Should never appear publicly.',
        startingPrice: 50000,
        bidIncrement: 1000,
        startDate: liveStart,
        endDate: liveEnd,
      }),
    });
    const draftData = await draftRes.json();
    const draftAuc = draftData.auction;
    assert(draftAuc && draftAuc.status === 'DRAFT', 'Created auction is in DRAFT status');

    const allPublicRes = await fetch(`${BASE_URL}/auctions`);
    const allPublic = await allPublicRes.json();
    assert(
      !allPublic.auctions.some((a) => a._id === draftAuc._id || a.status === 'DRAFT'),
      'Public marketplace strictly omits DRAFT auctions'
    );

    // Test 14: Private Seller Data Redaction
    const sampleItem = allPublic.auctions[0];
    assert(sampleItem?.seller?.name !== undefined, 'Seller public name is provided');
    assert(sampleItem?.seller?.trustScore !== undefined, 'Seller public trust score is provided');
    assert(sampleItem?.seller?.password === undefined, 'Seller password is strictly omitted');
    assert(sampleItem?.seller?.email === undefined, 'Seller private email is omitted from marketplace');
    assert(sampleItem?.seller?.phone === undefined, 'Seller private phone is omitted from marketplace');

    // -------------------------------------------------------------
    // PART B: PHASE 11 ADMIN ANALYTICS TESTS (15-30)
    // -------------------------------------------------------------
    console.log('\n--- PART B: ADMIN ANALYTICS TESTS ---');

    // Test 15: Admin Analytics Overview returns HTTP 200
    const analyticsRes = await fetch(`${BASE_URL}/admin/analytics/overview?dateRange=30d`, {
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    const analyticsData = await analyticsRes.json();
    assert(analyticsRes.status === 200, 'Admin can retrieve platform analytics overview (HTTP 200)');
    assert(analyticsData.success === true, 'Response contains success: true');
    assert(analyticsData.analytics !== undefined, 'Response contains analytics object');

    // Test 16: Guest Access -> 401
    const guestAnalyticsRes = await fetch(`${BASE_URL}/admin/analytics/overview`);
    assert(guestAnalyticsRes.status === 401, 'Guest analytics request rejected (HTTP 401)');

    // Test 17: Buyer Access -> 403
    const buyerAnalyticsRes = await fetch(`${BASE_URL}/admin/analytics/overview`, {
      headers: { Authorization: `Bearer ${tokenBuyer}` },
    });
    assert(buyerAnalyticsRes.status === 403, 'Buyer analytics request rejected (HTTP 403 Forbidden)');

    // Test 18: Seller Access -> 403
    const sellerAnalyticsRes = await fetch(`${BASE_URL}/admin/analytics/overview`, {
      headers: { Authorization: `Bearer ${tokenSeller}` },
    });
    assert(sellerAnalyticsRes.status === 403, 'Seller analytics request rejected (HTTP 403 Forbidden)');

    // Test 19: User Metrics Accuracy
    const uMetrics = analyticsData.analytics.users;
    assert(typeof uMetrics.total === 'number' && uMetrics.total > 0, 'User metric total is positive integer');
    assert(typeof uMetrics.buyers === 'number', 'User metric buyers count returned');
    assert(typeof uMetrics.sellers === 'number', 'User metric sellers count returned');
    assert(typeof uMetrics.admins === 'number' && uMetrics.admins >= 1, 'User metric admins count >= 1');
    assert(typeof uMetrics.blocked === 'number', 'User metric blocked users returned');
    assert(typeof uMetrics.verified === 'number', 'User metric verified users returned');

    // Test 20: Product Metrics Accuracy
    const pMetrics = analyticsData.analytics.products;
    assert(typeof pMetrics.total === 'number' && pMetrics.total >= 2, 'Product metric total returned');
    assert(typeof pMetrics.approved === 'number' && pMetrics.approved >= 2, 'Product metric approved count returned');
    assert(typeof pMetrics.draft === 'number', 'Product metric draft count returned');
    assert(typeof pMetrics.pending === 'number', 'Product metric pending count returned');
    assert(typeof pMetrics.rejected === 'number', 'Product metric rejected count returned');

    // Test 21: Auction Metrics Accuracy
    const aMetrics = analyticsData.analytics.auctions;
    assert(typeof aMetrics.total === 'number' && aMetrics.total >= 2, 'Auction metric total returned');
    assert(typeof aMetrics.live === 'number', 'Auction metric live count returned');
    assert(typeof aMetrics.scheduled === 'number', 'Auction metric scheduled count returned');
    assert(typeof aMetrics.ended === 'number', 'Auction metric ended count returned');
    assert(typeof aMetrics.totalViews === 'number', 'Auction totalViews metric returned');

    // Test 22: Bid Metrics Accuracy
    const bMetrics = analyticsData.analytics.bids;
    assert(typeof bMetrics.total === 'number', 'Bid metric total returned');
    assert(typeof bMetrics.totalVolume === 'number', 'Bid totalVolume metric returned');

    // Test 23: Deal / Transaction Metrics (Zero Payment Compliant)
    const dMetrics = analyticsData.analytics.deals;
    assert(typeof dMetrics.total === 'number', 'Deal metric total returned');
    assert(typeof dMetrics.pending === 'number', 'Deal metric pending returned');
    assert(typeof dMetrics.completed === 'number', 'Deal metric completed returned');
    assert(typeof dMetrics.completedDealValue === 'number', 'Deal completedDealValue metric returned');

    // Test 24: Dispute Metrics Accuracy
    const dispMetrics = analyticsData.analytics.disputes;
    assert(typeof dispMetrics.total === 'number', 'Dispute metric total returned');
    assert(typeof dispMetrics.open === 'number', 'Dispute metric open returned');
    assert(typeof dispMetrics.resolved === 'number', 'Dispute metric resolved returned');
    assert(dispMetrics.decisions !== undefined, 'Dispute resolution decisions breakdown returned');

    // Test 25: Trust & Reputation Metrics
    const tMetrics = analyticsData.analytics.trust;
    assert(typeof tMetrics.averageScore === 'number' && tMetrics.averageScore >= 0, 'Platform average trust score returned');
    assert(typeof tMetrics.averageSellerRating === 'number', 'Platform average seller rating returned');
    assert(tMetrics.distribution !== undefined, 'Trust score distribution histogram returned');
    assert(typeof tMetrics.distribution.tier3 === 'number', 'Trust histogram tier 41-60 present');

    // Test 26: Date Range Filter
    const todayRes = await fetch(`${BASE_URL}/admin/analytics/overview?dateRange=today`, {
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    const todayData = await todayRes.json();
    assert(todayRes.status === 200, 'dateRange=today returns HTTP 200');
    assert(todayData.analytics.dateRange === 'today', 'Analytics response echoes active dateRange');

    const allTimeRes = await fetch(`${BASE_URL}/admin/analytics/overview?dateRange=all`, {
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    const allTimeData = await allTimeRes.json();
    assert(allTimeRes.status === 200, 'dateRange=all returns HTTP 200');
    assert(allTimeData.analytics.users.newInPeriod >= todayData.analytics.users.newInPeriod, 'All time new users >= today new users');

    // Test 27: Invalid Date Range
    const invalidDateRes = await fetch(`${BASE_URL}/admin/analytics/overview?dateRange=invalidPeriod123`, {
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    assert(invalidDateRes.status === 400, 'Invalid dateRange rejected (HTTP 400)');

    // Test 28: Data Sanitization in Top Sellers & Activity
    const topSellersList = analyticsData.analytics.topSellers;
    assert(Array.isArray(topSellersList), 'Top sellers array returned');
    if (topSellersList.length > 0) {
      assert(topSellersList[0].name !== undefined, 'Top seller contains public name');
      assert(topSellersList[0].password === undefined, 'Top seller password omitted');
      assert(topSellersList[0].phone === undefined, 'Top seller phone omitted');
    }

    // Test 29: Deal Amount Terminology (Zero Payment Compliance)
    assert(dMetrics.completedDealValue !== undefined, 'Uses completedDealValue instead of revenue');
    assert(analyticsData.analytics.revenue === undefined, 'No revenue metric exists');
    assert(analyticsData.analytics.income === undefined, 'No income metric exists');
    assert(analyticsData.analytics.checkout === undefined, 'No checkout metric exists');

    // Test 30: Zero Payment Metrics Verification
    const payloadKeys = JSON.stringify(analyticsData.analytics);
    assert(!payloadKeys.includes('paymentGateway'), 'No paymentGateway in analytics payload');
    assert(!payloadKeys.includes('paymentMethod'), 'No paymentMethod in analytics payload');
    assert(!payloadKeys.includes('paymentStatus'), 'No paymentStatus in analytics payload');

  } catch (err) {
    console.error('Fatal test exception in Phase 10+11:', err);
    failed++;
  }

  console.log('\n========================================');
  console.log(`PHASE 10+11 TEST SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log('========================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
