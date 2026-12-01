/**
 * Comprehensive Marketplace Product Image Resolution Verification
 * AuctionTrust Platform
 */

const BASE_URL = 'http://localhost:5000/api';
const BACKEND_STATIC = 'http://localhost:5000';

function resolveImageUrl(imagePath) {
  if (!imagePath || typeof imagePath !== 'string' || !imagePath.trim()) {
    return 'FALLBACK_IMAGE_DATA_URI';
  }
  const clean = imagePath.trim();
  if (clean.startsWith('http://') || clean.startsWith('https://') || clean.startsWith('data:image/')) {
    return clean;
  }
  return `${BACKEND_STATIC}${clean.startsWith('/') ? '' : '/'}${clean}`;
}

async function verifyMarketplaceImages() {
  console.log('========================================================');
  console.log('MARKETPLACE & AUCTION PRODUCT IMAGE RESOLUTION VERIFICATION');
  console.log('========================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, msg, details = '') {
    if (condition) {
      console.log(`✅ PASS: ${msg}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${msg} ${details ? `(${details})` : ''}`);
      failed++;
    }
  }

  try {
    // 1. Fetch Marketplace Auctions
    const auctionRes = await fetch(`${BASE_URL}/auctions?limit=50`);
    const auctionData = await auctionRes.json();
    assert(auctionRes.status === 200, 'GET /api/auctions returns HTTP 200');
    assert(Array.isArray(auctionData.auctions), 'Auctions array returned');

    console.log(`\nInspecting ${auctionData.auctions.length} auctions on the marketplace:`);
    let checkedCount = 0;
    for (const a of auctionData.auctions) {
      const product = a.product || {};
      const imgPath = product.images?.[0];
      const resolvedUrl = resolveImageUrl(imgPath);

      if (resolvedUrl.startsWith('http')) {
        const imgRes = await fetch(resolvedUrl);
        assert(
          imgRes.status === 200,
          `Auction "${a.title.substring(0, 30)}..." image at ${resolvedUrl} returned HTTP 200`,
          `Status: ${imgRes.status}`
        );
        checkedCount++;
      } else {
        assert(resolvedUrl.startsWith('FALLBACK_') || resolvedUrl.startsWith('data:image/'), `Auction "${a.title}" safely resolved to fallback`);
      }
    }
    console.log(`Verified ${checkedCount} live auction images over HTTP.\n`);

    // 2. Fetch Approved Products
    const prodRes = await fetch(`${BASE_URL}/products?limit=50`);
    const prodData = await prodRes.json();
    assert(prodRes.status === 200, 'GET /api/products returns HTTP 200');
    assert(Array.isArray(prodData.products), 'Products array returned');

    console.log(`Inspecting ${prodData.products.length} approved products:`);
    let prodChecked = 0;
    for (const p of prodData.products) {
      const imgPath = p.images?.[0];
      const resolvedUrl = resolveImageUrl(imgPath);

      if (resolvedUrl.startsWith('http')) {
        const imgRes = await fetch(resolvedUrl);
        assert(
          imgRes.status === 200,
          `Product "${p.title.substring(0, 30)}..." image at ${resolvedUrl} returned HTTP 200`,
          `Status: ${imgRes.status}`
        );
        prodChecked++;
      } else {
        assert(resolvedUrl.startsWith('FALLBACK_') || resolvedUrl.startsWith('data:image/'), `Product "${p.title}" safely resolved to fallback`);
      }
    }
    console.log(`Verified ${prodChecked} approved product images over HTTP.\n`);

  } catch (err) {
    console.error('Fatal error during marketplace image verification:', err);
    failed++;
  }

  console.log('========================================================');
  console.log(`VERIFICATION SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log('========================================================\n');

  process.exit(failed > 0 ? 1 : 0);
}

verifyMarketplaceImages();
