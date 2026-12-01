/**
 * End-to-End Product Image Upload & Retrieval Test Suite
 * AuctionTrust Platform
 */

const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:5000/api';
const BACKEND_STATIC = 'http://localhost:5000';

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

async function runImagePipelineTests() {
  console.log('========================================================');
  console.log('PRODUCT IMAGE PIPELINE & STATIC SERVING TESTS');
  console.log('========================================================\n');

  try {
    // 1. Check direct static serving of existing sample images
    const sampleNames = ['sample1.jpg', 'sample2.jpg', 'macbook.jpg', 'camera.jpg', 'drone.jpg', 'chassis.jpg', 'default.jpg'];
    for (const name of sampleNames) {
      const res = await fetch(`${BACKEND_STATIC}/uploads/products/${name}`);
      assert(res.status === 200, `Static image /uploads/products/${name} returns HTTP 200`);
    }

    // 2. Register / Login Seller
    const rand = Math.floor(Math.random() * 1000000);
    const sellerEmail = `img_seller_${rand}@example.com`;
    const regRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Image Test Seller ${rand}`,
        email: sellerEmail,
        password: 'Password123!',
        role: 'SELLER',
      }),
    });
    const regData = await regRes.json();
    const sellerToken = regData.token;
    assert(!!sellerToken, 'Seller registered and token obtained');

    // 3. Create a temporary test image file to upload
    const testImgPath = path.join(__dirname, `temp_upload_${rand}.jpg`);
    fs.writeFileSync(
      testImgPath,
      `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#3B82F6"/><text x="200" y="150" fill="#FFF" font-size="20" text-anchor="middle">Live Upload Test ${rand}</text></svg>`,
      'utf8'
    );

    // 4. Test POST /api/products/upload via native FormData
    const fileBuffer = fs.readFileSync(testImgPath);
    const blob = new Blob([fileBuffer], { type: 'image/jpeg' });
    const form = new FormData();
    form.append('images', blob, `test_product_${rand}.jpg`);

    const uploadRes = await fetch(`${BASE_URL}/products/upload`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${sellerToken}`,
      },
      body: form,
    });
    const uploadData = await uploadRes.json();

    assert(uploadRes.status === 200, 'Image upload endpoint returns HTTP 200');
    assert(uploadData.success === true, 'Image upload response success: true');
    assert(Array.isArray(uploadData.images) && uploadData.images.length > 0, 'Image upload returns array of image paths');
    const uploadedPath = uploadData.images[0];
    console.log(`   Uploaded image path: ${uploadedPath}`);

    // 5. Verify the uploaded image is physically accessible over HTTP
    const verifyImgRes = await fetch(`${BACKEND_STATIC}${uploadedPath}`);
    assert(verifyImgRes.status === 200, `Uploaded image accessible statically at ${uploadedPath} (HTTP 200)`);

    // 6. Create product using the uploaded image
    const createProdRes = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sellerToken}`,
      },
      body: JSON.stringify({
        title: `Upload Test Product ${rand}`,
        description: 'High performance testing product with live uploaded image.',
        category: 'Electronics',
        condition: 'NEW',
        location: 'Mumbai, Maharashtra',
        images: [uploadedPath],
      }),
    });
    const createProdData = await createProdRes.json();
    assert(createProdRes.status === 201, 'Product created with uploaded image path (HTTP 201)');
    assert(createProdData.product?.images?.[0] === uploadedPath, 'MongoDB document stores correct image reference');

    // 7. Clean up temporary test file
    if (fs.existsSync(testImgPath)) {
      fs.unlinkSync(testImgPath);
    }

  } catch (err) {
    console.error('Fatal test error in image pipeline suite:', err);
    failed++;
  }

  console.log('\n========================================================');
  console.log(`IMAGE PIPELINE TEST SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log('========================================================\n');

  process.exit(failed > 0 ? 1 : 0);
}

runImagePipelineTests();
