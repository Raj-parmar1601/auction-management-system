const BASE_URL = 'http://localhost:5000/api';

async function runComprehensiveSafetyAudit() {
  console.log('========================================================');
  console.log('COMPREHENSIVE AUCTION & PRODUCT SAFETY AUDIT');
  console.log('========================================================\n');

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

  try {
    const timestamp = Date.now();

    // 1. Login Admin
    const adminLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@auction.com', password: 'Admin@12345' })
    });
    const adminLoginData = await adminLoginRes.json();
    const adminToken = adminLoginData.token;
    assert(adminLoginRes.status === 200 && adminToken, 'Admin login successful');

    // Count initial products & auctions in database
    const initialProdsRes = await fetch(`${BASE_URL}/admin/products`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const initialProdsData = await initialProdsRes.json();
    const initialProdCount = initialProdsData.pagination?.total || 0;

    const initialAuctionsRes = await fetch(`${BASE_URL}/auctions`);
    const initialAuctionsData = await initialAuctionsRes.json();
    const initialAuctionCount = initialAuctionsData.pagination?.total || 0;

    console.log(`\n[BASELINE] Initial Products: ${initialProdCount} | Initial Auctions: ${initialAuctionCount}\n`);

    // 2. SIMULATE ADMIN PAGE NAVIGATION (Multiple GET Requests)
    console.log('--> Simulating Admin navigating multiple pages (Product Review, Disputes, Audit Bids, Analytics, Audit Logs)...');
    await fetch(`${BASE_URL}/admin/products`, { headers: { Authorization: `Bearer ${adminToken}` } });
    await fetch(`${BASE_URL}/admin/disputes`, { headers: { Authorization: `Bearer ${adminToken}` } });
    await fetch(`${BASE_URL}/admin/bids`, { headers: { Authorization: `Bearer ${adminToken}` } });
    await fetch(`${BASE_URL}/admin/analytics/overview`, { headers: { Authorization: `Bearer ${adminToken}` } });
    await fetch(`${BASE_URL}/admin/audit-logs`, { headers: { Authorization: `Bearer ${adminToken}` } });

    // Verify counts remain unchanged
    const afterAdminNavProds = await (await fetch(`${BASE_URL}/admin/products`, { headers: { Authorization: `Bearer ${adminToken}` } })).json();
    const afterAdminNavAuctions = await (await fetch(`${BASE_URL}/auctions`)).json();

    assert(afterAdminNavProds.pagination?.total === initialProdCount, 'Admin page navigation created 0 new products');
    assert(afterAdminNavAuctions.pagination?.total === initialAuctionCount, 'Admin page navigation created 0 new auctions');

    // 3. REGISTER NEW SELLER AND SIMULATE SELLER NAVIGATION WITHOUT SUBMITTING
    const sellerEmail = `safety_seller_${timestamp}@example.com`;
    const regRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Safety Audit Seller',
        email: sellerEmail,
        password: 'Password123!',
        role: 'SELLER'
      })
    });
    const regData = await regRes.json();
    const sellerToken = regData.token;
    assert(regRes.status === 201 && sellerToken, `Registered seller: ${sellerEmail}`);

    console.log('--> Simulating Seller navigating pages (Dashboard, Inventory, My Auctions, Create Auction page load)...');
    await fetch(`${BASE_URL}/users/profile`, { headers: { Authorization: `Bearer ${sellerToken}` } });
    await fetch(`${BASE_URL}/products/my-products`, { headers: { Authorization: `Bearer ${sellerToken}` } });
    await fetch(`${BASE_URL}/auctions/my-auctions`, { headers: { Authorization: `Bearer ${sellerToken}` } });

    const sellerMyAuctionsBefore = await (await fetch(`${BASE_URL}/auctions/my-auctions`, { headers: { Authorization: `Bearer ${sellerToken}` } })).json();
    assert(sellerMyAuctionsBefore.auctions?.length === 0, 'Opening Seller My Auctions created 0 auctions');

    // 4. TEST PRODUCT CREATION & APPROVAL FLOW
    console.log('\n--> Testing Manual Product Creation & Admin Approval Flow...');

    // A. Seller creates product (starts as DRAFT)
    const createProdRes = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sellerToken}`
      },
      body: JSON.stringify({
        title: `Sony Bravia 4K OLED TV ${timestamp}`,
        description: 'Brand new 65-inch 4K OLED Television with HDR10+',
        category: 'Electronics',
        subCategory: 'Televisions',
        images: ['/uploads/products/sample_tv.jpg']
      })
    });
    const createProdData = await createProdRes.json();
    const productId = createProdData.product._id;
    assert(createProdRes.status === 201, 'Seller created product draft');
    assert(createProdData.product.status === 'DRAFT', 'Initial product status is DRAFT');

    // B. Seller submits product (changes to PENDING_APPROVAL)
    const submitProdRes = await fetch(`${BASE_URL}/products/${productId}/submit`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${sellerToken}` }
    });
    const submitProdData = await submitProdRes.json();
    assert(submitProdData.product.status === 'PENDING_APPROVAL', 'Submitted product status is PENDING_APPROVAL');

    // C. Admin fetches pending products multiple times (refresh simulation)
    console.log('--> Simulating Admin refreshing Product Review page multiple times...');
    for (let i = 0; i < 3; i++) {
      await fetch(`${BASE_URL}/admin/products?status=PENDING_APPROVAL`, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
    }

    const checkProdRes = await fetch(`${BASE_URL}/products/${productId}`, {
      headers: { Authorization: `Bearer ${sellerToken}` }
    });
    const checkProdData = await checkProdRes.json();
    assert(checkProdData.product.status === 'PENDING_APPROVAL', 'Product remains PENDING_APPROVAL after multiple Admin page refreshes (No auto-approval)');

    // D. Admin explicitly clicks Approve
    const approveRes = await fetch(`${BASE_URL}/admin/products/${productId}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const approveData = await approveRes.json();
    assert(approveRes.status === 200 && approveData.product.status === 'APPROVED', 'Explicit Admin approval changes status to APPROVED');

    // 5. TEST MANUAL AUCTION CREATION & DUPLICATE PREVENTION
    console.log('\n--> Testing Manual Auction Creation & Duplicate Prevention...');

    const startDate = new Date(Date.now() + 60000).toISOString();
    const endDate = new Date(Date.now() + 86400000).toISOString();

    // A. Explicitly submit Create Auction form ONCE
    const createAucRes = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sellerToken}`
      },
      body: JSON.stringify({
        title: `Auction: Sony Bravia 4K TV ${timestamp}`,
        description: 'Bidding for 65-inch OLED TV',
        productId,
        startingPrice: 50000,
        reservePrice: 75000,
        minBidIncrement: 1000,
        startDate,
        endDate
      })
    });
    const createAucData = await createAucRes.json();
    assert(createAucRes.status === 201 && createAucData.auction._id, 'Manual Create Auction returned HTTP 201 with created Auction ID');

    // B. Verify duplicate creation attempt for same product is REJECTED
    const dupAucRes = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sellerToken}`
      },
      body: JSON.stringify({
        title: `Duplicate Auction Attempt ${timestamp}`,
        description: 'Should fail',
        productId,
        startingPrice: 50000,
        startDate,
        endDate
      })
    });
    const dupAucData = await dupAucRes.json();
    assert(dupAucRes.status === 400 && dupAucData.message.includes('already exists'), 'Duplicate auction attempt for same product rejected with HTTP 400');

    // C. Verify Seller My Auctions has exactly 1 auction created for this seller
    const finalSellerAuctions = await (await fetch(`${BASE_URL}/auctions/my-auctions`, { headers: { Authorization: `Bearer ${sellerToken}` } })).json();
    assert(finalSellerAuctions.auctions?.length === 1, 'Seller My Auctions contains exactly 1 manually-created auction');

  } catch (err) {
    console.error('Fatal audit exception:', err);
    failed++;
  }

  console.log('\n========================================================');
  console.log(`SAFETY AUDIT SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log('========================================================\n');
}

runComprehensiveSafetyAudit();
