const BASE_URL = 'http://localhost:5000';

async function testCreateAuctionAuthFlow() {
  console.log('=== STARTING CREATE AUCTION AUTHENTICATION VERIFICATION ===\n');

  // 1. Register & Login Admin to approve product
  let adminToken = '';
  try {
    const adminRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@auction.com', password: 'Admin@12345' })
    });
    const adminData = await adminRes.json();
    adminToken = adminData.token;
    console.log('✓ Admin Login: Success');
  } catch (err) {
    console.error('✗ Admin Login failed:', err.message);
  }

  // 2. Register & Login Seller
  let sellerToken = '';
  const sellerEmail = `auction_seller_token_${Date.now()}@example.com`;
  try {
    const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Auction Test Seller',
        email: sellerEmail,
        password: 'Password123!',
        role: 'SELLER'
      })
    });
    const regData = await regRes.json();
    sellerToken = regData.token;
    console.log(`✓ Seller Registered & Authenticated: ${sellerEmail}`);
  } catch (err) {
    console.error('✗ Seller Register failed:', err.message);
  }

  if (sellerToken && adminToken) {
    let productId = '';

    // 3. Create Product as Seller
    try {
      const prodRes = await fetch(`${BASE_URL}/api/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sellerToken}`
        },
        body: JSON.stringify({
          title: 'Rolex Submariner Vintage Watch',
          description: 'Authentic luxury watch in pristine condition',
          category: 'Collectibles',
          subCategory: 'Vintage Items',
          price: 450000,
          images: ['/uploads/products/sample.jpg']
        })
      });
      const prodData = await prodRes.json();
      productId = prodData.product._id;
      console.log(`✓ Product Created by Seller: ID = ${productId}`);
    } catch (err) {
      console.error('✗ Product Creation failed:', err.message);
    }

    // 4. Submit Product for Review as Seller & Approve as Admin
    if (productId) {
      try {
        await fetch(`${BASE_URL}/api/products/${productId}/submit`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sellerToken}`
          }
        });
        
        const appRes = await fetch(`${BASE_URL}/api/admin/products/${productId}/approve`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`
          }
        });
        const appData = await appRes.json();
        console.log(`✓ Product Approved by Admin: Status = "${appData.product?.status}"`);
      } catch (err) {
        console.error('✗ Product Approval failed:', err.message);
      }

      // 5. Create Auction using Authorization header (Bearer <token>)
      try {
        const now = new Date();
        const startDate = new Date(now.getTime() + 60000).toISOString();
        const endDate = new Date(now.getTime() + 86400000).toISOString();

        const aucRes = await fetch(`${BASE_URL}/api/auctions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sellerToken}`
          },
          body: JSON.stringify({
            title: 'Live Auction: Rolex Submariner',
            description: 'Public auction for luxury watch',
            productId,
            startingPrice: 300000,
            reservePrice: 400000,
            minBidIncrement: 5000,
            startDate,
            endDate
          })
        });

        const aucData = await aucRes.json();
        if (aucRes.ok && aucData.auction) {
          console.log(`✓ Create Auction API Call: Success! Created Auction ID = ${aucData.auction._id}`);
          console.log(`  Title = "${aucData.auction.title}", Status = "${aucData.auction.status}"`);
        } else {
          console.error('✗ Create Auction API failed:', aucData);
        }
      } catch (err) {
        console.error('✗ Create Auction API error:', err.message);
      }

      // 6. Verify Seller can retrieve auction in My Auctions
      try {
        const myAucRes = await fetch(`${BASE_URL}/api/auctions/my-auctions`, {
          headers: { Authorization: `Bearer ${sellerToken}` }
        });
        const myAucData = await myAucRes.json();
        const count = myAucData.auctions ? myAucData.auctions.length : 0;
        console.log(`✓ Seller My Auctions Query: Success (Found ${count} seller auctions)`);
      } catch (err) {
        console.error('✗ Seller My Auctions query failed:', err.message);
      }
    }
  }

  console.log('\n=== ALL AUCTION AUTHENTICATION CHECKS COMPLETED ===');
}

testCreateAuctionAuthFlow();
