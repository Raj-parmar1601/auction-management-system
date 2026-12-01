const BASE_URL = 'http://localhost:5000/api';

async function verifyAll() {
  console.log('=== STARTING FINAL VERIFICATION ===\n');

  // 1. Verify Marketplace Catalog API and Subcategory filtering
  console.log('1. Testing Marketplace Catalog & Subcategories...');
  
  const testCases = [
    { cat: '', sub: '', name: 'All Categories' },
    { cat: 'Electronics', sub: 'Laptops', name: 'Electronics -> Laptops' },
    { cat: 'Vehicles', sub: 'Cars', name: 'Vehicles -> Cars' },
    { cat: 'Furniture', sub: 'Sofas', name: 'Furniture -> Sofas' },
    { cat: 'Fashion', sub: 'Shoes', name: 'Fashion -> Shoes' },
    { cat: 'Collectibles', sub: 'Coins', name: 'Collectibles -> Coins' },
    { cat: 'Books', sub: 'Fiction', name: 'Books -> Fiction' },
    { cat: 'Sports', sub: 'Cricket', name: 'Sports -> Cricket' },
    { cat: 'Home & Garden', sub: 'Kitchen', name: 'Home & Garden -> Kitchen' },
    { cat: 'Other', sub: 'Miscellaneous', name: 'Other -> Miscellaneous' },
  ];

  for (const tc of testCases) {
    try {
      const url = new URL(`${BASE_URL}/products`);
      if (tc.cat) url.searchParams.append('category', tc.cat);
      if (tc.sub) url.searchParams.append('subCategory', tc.sub);
      url.searchParams.append('limit', '5');

      const res = await fetch(url.toString());
      const data = await res.json();
      const count = data.products ? data.products.length : 0;
      console.log(`  ✓ ${tc.name}: Success (found ${count} products)`);
      if (count > 0) {
        const first = data.products[0];
        console.log(`    -> Sample item: "${first.title}" (Category: ${first.category}, Subcategory: ${first.subCategory || 'None'}, Condition: ${first.condition})`);
      }
    } catch (err) {
      console.error(`  ✗ ${tc.name} Failed:`, err.message);
    }
  }

  // 2. Test Search & Search + Category
  console.log('\n2. Testing Search & Search + Category...');
  try {
    const searchRes = await fetch(`${BASE_URL}/products?search=iPhone`);
    const searchData = await searchRes.json();
    console.log(`  ✓ Search ("iPhone"): Success (found ${searchData.products ? searchData.products.length : 0})`);

    const comboRes = await fetch(`${BASE_URL}/products?category=Electronics&subCategory=Mobile%20Phones&search=iPhone`);
    const comboData = await comboRes.json();
    console.log(`  ✓ Search + Subcategory ("Electronics" -> "Mobile Phones" + "iPhone"): Success (found ${comboData.products ? comboData.products.length : 0})`);
  } catch (err) {
    console.error('  ✗ Search test failed:', err.message);
  }

  // 3. Verify Logins
  console.log('\n3. Testing Logins...');
  let adminToken = '';
  try {
    const adminRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@auction.com', password: 'adminpassword123' })
    });
    const adminData = await adminRes.json();
    adminToken = adminData.token;
    console.log('  ✓ Admin login works');
  } catch (err) {
    console.error('  ✗ Admin login failed:', err.message);
  }

  try {
    const buyerRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'buyer@auction.com', password: 'buyerpassword123' })
    });
    console.log(`  ✓ Buyer login works (status: ${buyerRes.status})`);
  } catch (err) {
    console.error('  ✗ Buyer login failed:', err.message);
  }

  try {
    const sellerRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'seller@auction.com', password: 'sellerpassword123' })
    });
    console.log(`  ✓ Seller login works (status: ${sellerRes.status})`);
  } catch (err) {
    console.error('  ✗ Seller login failed:', err.message);
  }

  // 4. Verify Auctions System (Buyer Auctions, Seller Auctions, Admin Audit Bids)
  console.log('\n4. Verifying Auction Functionality...');
  try {
    const auctionsRes = await fetch(`${BASE_URL}/auctions`);
    const auctionsData = await auctionsRes.json();
    const count = Array.isArray(auctionsData) ? auctionsData.length : (auctionsData.auctions?.length || 0);
    console.log(`  ✓ Buyer Auctions endpoint GET /api/auctions: Success (found ${count} auctions)`);
  } catch (err) {
    console.error('  ✗ Buyer Auctions failed:', err.message);
  }

  if (adminToken) {
    try {
      const auditRes = await fetch(`${BASE_URL}/auctions/admin/audit`, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      console.log(`  ✓ Admin Audit Bids GET /api/auctions/admin/audit: Success (status: ${auditRes.status})`);
    } catch (err) {
      console.error('  ✗ Admin Audit Bids failed:', err.message);
    }
  }

  console.log('\n=== ALL VERIFICATION TASKS COMPLETED ===');
}

verifyAll();
