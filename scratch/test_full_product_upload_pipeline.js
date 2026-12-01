const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:5000/api';
const BACKEND_STATIC = 'http://localhost:5000';

function getFullImageUrl(imageInput) {
  if (!imageInput) return 'FALLBACK';

  let rawPath = imageInput;
  if (Array.isArray(imageInput) && imageInput.length > 0) rawPath = imageInput[0];
  if (typeof rawPath === 'object' && rawPath !== null) {
    rawPath = rawPath.url || rawPath.path || rawPath.filename || rawPath.src || '';
  }
  if (typeof rawPath !== 'string' || !rawPath.trim()) return 'FALLBACK';

  const cleanPath = rawPath.trim().replace(/\\/g, '/');
  if (
    cleanPath.startsWith('http://') ||
    cleanPath.startsWith('https://') ||
    cleanPath.startsWith('data:image/') ||
    cleanPath.startsWith('blob:')
  ) {
    return cleanPath;
  }

  const stripped = cleanPath.replace(/^\/+/, '');
  if (stripped.startsWith('uploads/')) {
    return `${BACKEND_STATIC}/${stripped}`;
  }
  if (!stripped.includes('/')) {
    return `${BACKEND_STATIC}/uploads/products/${stripped}`;
  }
  return `${BACKEND_STATIC}/${stripped}`;
}

async function testFullProductUploadPipeline() {
  console.log('=== END-TO-END PRODUCT IMAGE UPLOAD & AUCTION PIPELINE TEST ===\n');

  const stamp = Date.now();
  const sellerEmail = `seller_upload_${stamp}@test.com`;

  // 1. Register Seller
  const sellerRegRes = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: `Upload Seller ${stamp}`,
      email: sellerEmail,
      password: 'Password123!',
      role: 'SELLER',
    }),
  });
  const sellerData = await sellerRegRes.json();
  const sellerToken = sellerData.token;
  console.log('1. Registered Seller successfully.');

  // 2. Admin Login
  const adminRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@auction.com',
      password: 'Admin@12345',
    }),
  });
  const adminData = await adminRes.json();
  if (!adminRes.ok || !adminData.token) {
    console.error('Admin login failed:', adminData);
    process.exit(1);
  }
  const adminToken = adminData.token;
  console.log('2. Logged in as Admin successfully.');

  // 3. Prepare mock image file buffer
  const sampleImagePath = path.join(__dirname, '../backend/uploads/products/macbook.jpg');
  let imageBuffer;
  if (fs.existsSync(sampleImagePath)) {
    imageBuffer = fs.readFileSync(sampleImagePath);
  } else {
    imageBuffer = Buffer.from('fake-jpeg-data');
  }

  // Create multipart FormData
  const formData = new FormData();
  const blob = new Blob([imageBuffer], { type: 'image/jpeg' });
  formData.append('images', blob, `test_upload_${stamp}.jpg`);

  // 4. Upload Image via POST /api/products/upload
  const uploadRes = await fetch(`${BASE_URL}/products/upload`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${sellerToken}`,
    },
    body: formData,
  });

  const uploadData = await uploadRes.json();
  if (!uploadRes.ok || !uploadData.success || !uploadData.images?.[0]) {
    console.error('Image upload failed:', uploadData);
    process.exit(1);
  }

  const uploadedImagePath = uploadData.images[0];
  console.log(`3. Image uploaded successfully via API: "${uploadedImagePath}"`);

  // 5. Create Product with uploaded image
  const prodRes = await fetch(`${BASE_URL}/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sellerToken}`,
    },
    body: JSON.stringify({
      title: `Uploaded Laptop ${stamp}`,
      description: 'High performance laptop with verified uploaded image.',
      category: 'Electronics',
      condition: 'NEW',
      location: 'Bengaluru, India',
      images: [uploadedImagePath],
    }),
  });

  const prodData = await prodRes.json();
  if (!prodRes.ok || !prodData.success) {
    console.error('Product creation failed:', prodData);
    process.exit(1);
  }

  const productId = prodData.product._id;
  console.log(`4. Product created successfully: ID=${productId}`);
  console.log(`   Product images array in DB:`, prodData.product.images);

  // Submit product for review
  await fetch(`${BASE_URL}/products/${productId}/submit`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${sellerToken}` },
  });

  // 6. Admin Approves Product
  const approveRes = await fetch(`${BASE_URL}/admin/products/${productId}/approve`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${adminToken}`,
    },
  });

  const approveData = await approveRes.json();
  if (!approveRes.ok || !approveData.success) {
    console.error('Product approval failed:', approveData);
    process.exit(1);
  }
  console.log('5. Admin approved product.');

  // 7. Seller Creates Auction
  const now = new Date();
  const startDate = new Date(now.getTime() - 60000).toISOString(); // 1 minute ago (LIVE)
  const endDate = new Date(now.getTime() + 86400000).toISOString(); // 24 hours later

  const aucCreateRes = await fetch(`${BASE_URL}/auctions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sellerToken}`,
    },
    body: JSON.stringify({
      productId,
      title: `Auction for Uploaded Laptop ${stamp}`,
      description: 'Auction listing for verified uploaded laptop.',
      startingPrice: 50000,
      bidIncrement: 1000,
      startDate,
      endDate,
    }),
  });

  const aucCreateData = await aucCreateRes.json();
  if (!aucCreateRes.ok || !aucCreateData.success) {
    console.error('Auction creation failed:', aucCreateData);
    process.exit(1);
  }

  const auctionId = aucCreateData.auction._id;
  console.log(`6. Auction created successfully: ID=${auctionId}`);

  // 8. Seller Publishes Auction
  const pubRes = await fetch(`${BASE_URL}/auctions/${auctionId}/publish`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${sellerToken}`,
    },
  });

  const pubData = await pubRes.json();
  if (!pubRes.ok || !pubData.success) {
    console.error('Auction publish failed:', pubData);
    process.exit(1);
  }
  console.log('7. Seller published auction.');

  // 9. Fetch Public Marketplace Listing
  const marketplaceRes = await fetch(`${BASE_URL}/auctions?search=${stamp}`);
  const marketplaceData = await marketplaceRes.json();

  if (!marketplaceRes.ok || !marketplaceData.auctions || marketplaceData.auctions.length === 0) {
    console.error('Auction not found in public marketplace response:', marketplaceData);
    process.exit(1);
  }

  const foundAuction = marketplaceData.auctions[0];
  console.log('\n8. Public Marketplace Auction Record retrieved:');
  console.log('   Auction Title:', foundAuction.title);
  console.log('   Product Object present:', !!foundAuction.product);
  console.log('   Product Title:', foundAuction.product?.title);
  console.log('   Product Images:', foundAuction.product?.images);

  // 10. Verify image URL HTTP 200 response
  const imageSrc = getFullImageUrl(foundAuction.product?.images?.[0]);
  console.log(`\n9. Constructing browser Image URL: "${imageSrc}"`);

  const imgHttpRes = await fetch(imageSrc);
  if (imgHttpRes.status === 200) {
    console.log(`✅ SUCCESS: Browser Image URL returned HTTP 200 OK!`);
  } else {
    console.error(`❌ FAIL: Browser Image URL returned HTTP ${imgHttpRes.status}`);
    process.exit(1);
  }

  // 11. Check Auction Details Page API (GET /api/auctions/:id)
  const detailRes = await fetch(`${BASE_URL}/auctions/${auctionId}`);
  const detailData = await detailRes.json();

  if (!detailRes.ok || !detailData.auction) {
    console.error('Auction Details API failed:', detailData);
    process.exit(1);
  }

  const detailImgSrc = getFullImageUrl(detailData.auction.product?.images?.[0]);
  const detailImgHttpRes = await fetch(detailImgSrc);
  if (detailImgHttpRes.status === 200) {
    console.log(`✅ SUCCESS: Auction Details Page Image URL returned HTTP 200 OK!`);
  } else {
    console.error(`❌ FAIL: Auction Details Page Image URL returned HTTP ${detailImgHttpRes.status}`);
    process.exit(1);
  }

  console.log('\n========================================================');
  console.log('END-TO-END PIPELINE VERIFICATION PASSED PERFECTLY!');
  console.log('========================================================\n');
}

testFullProductUploadPipeline().catch((err) => {
  console.error('Fatal error in pipeline test:', err);
  process.exit(1);
});
