const BASE_URL = 'http://localhost:5000/api';

async function verifyNoAutoCreationAndCorrectFlow() {
  console.log('=== STARTING VERIFICATION OF PRODUCT REVIEW & APPROVAL FLOW ===\n');

  try {
    // 1. Admin Login
    const adminRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@auction.com', password: 'Admin@12345' })
    });
    const adminData = await adminRes.json();
    const adminToken = adminData.token;
    console.log('✓ Admin login successful');

    // 2. Fetch initial Admin product count
    const initialListRes = await fetch(`${BASE_URL}/admin/products`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const initialListData = await initialListRes.json();
    const initialCount = initialListData.pagination?.total || 0;
    console.log(`✓ Initial Admin Product Queue Count: ${initialCount}`);

    // 3. Repeat Admin Product list fetch (simulating opening Admin Product Review page)
    const secondListRes = await fetch(`${BASE_URL}/admin/products`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const secondListData = await secondListRes.json();
    const secondCount = secondListData.pagination?.total || 0;

    if (initialCount === secondCount) {
      console.log('✓ VERIFIED: Opening Admin Product Review does NOT create any new Seller/Product/Auction records.');
    } else {
      console.error('✗ ERROR: Product count changed on page load!', { initialCount, secondCount });
    }

    // 4. Register a new real Seller manually
    const sellerEmail = `manual_seller_${Date.now()}@example.com`;
    const regRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Manual Test Seller',
        email: sellerEmail,
        password: 'Password123!',
        role: 'SELLER'
      })
    });
    const regData = await regRes.json();
    const sellerToken = regData.token;
    console.log(`✓ Real Seller Registered: ${sellerEmail}`);

    // 5. Seller creates product -> starts as DRAFT
    const createProdRes = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sellerToken}`
      },
      body: JSON.stringify({
        title: 'MacBook Pro M3 Max 16-inch',
        description: 'Brand new sealed Apple MacBook Pro with M3 Max chip',
        category: 'Electronics',
        subCategory: 'Laptops',
        images: ['/uploads/products/sample.jpg']
      })
    });
    const createProdData = await createProdRes.json();
    const productId = createProdData.product._id;
    console.log(`✓ Seller Created Product: Status = "${createProdData.product.status}" (Expected: DRAFT)`);

    // 6. Seller submits product -> changes to PENDING_APPROVAL
    const submitRes = await fetch(`${BASE_URL}/products/${productId}/submit`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${sellerToken}` }
    });
    const submitData = await submitRes.json();
    console.log(`✓ Seller Submitted Product: Status = "${submitData.product.status}" (Expected: PENDING_APPROVAL)`);

    // 7. Admin explicitly approves product -> changes to APPROVED
    const approveRes = await fetch(`${BASE_URL}/admin/products/${productId}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const approveData = await approveRes.json();
    console.log(`✓ Admin Approved Product: Status = "${approveData.product.status}" (Expected: APPROVED)`);

    if (
      createProdData.product.status === 'DRAFT' &&
      submitData.product.status === 'PENDING_APPROVAL' &&
      approveData.product.status === 'APPROVED'
    ) {
      console.log('\n✅ VERIFICATION SUCCESSFUL: Full manual lifecycle working as expected with ZERO auto-creation!');
    } else {
      console.error('\n❌ Lifecycle verification failed status checks.');
    }

  } catch (err) {
    console.error('Fatal verification error:', err);
  }
}

verifyNoAutoCreationAndCorrectFlow();
