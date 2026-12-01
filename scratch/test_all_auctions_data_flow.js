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

async function testAllAuctionsDataFlow() {
  console.log('=== COMPREHENSIVE AUCTION DATA FLOW & IMAGE VERIFICATION ===\n');

  // Fetch all public auctions
  const res = await fetch(`${BASE_URL}/auctions?limit=500`);
  const data = await res.json();

  if (!res.ok || !data.success) {
    console.error('Failed to fetch auctions:', data);
    process.exit(1);
  }

  const auctions = data.auctions || [];
  console.log(`Retrieved ${auctions.length} total public auctions from API.\n`);

  let totalValidImages = 0;
  let totalFallbacks = 0;
  let totalHttpFailures = 0;

  for (let i = 0; i < auctions.length; i++) {
    const a = auctions[i];
    const product = a.product || {};
    const imgSource =
      (product.images && product.images.length > 0 && product.images[0]) ||
      product.image ||
      (a.images && a.images.length > 0 && a.images[0]) ||
      a.image ||
      null;

    const resolvedUrl = getFullImageUrl(imgSource);

    if (resolvedUrl === 'FALLBACK' || resolvedUrl.startsWith('data:image/')) {
      console.log(`[Auction ${i + 1}] "${a.title.substring(0, 30)}" -> Genuinely no image -> Fallback`);
      totalFallbacks++;
    } else {
      const imgRes = await fetch(resolvedUrl);
      if (imgRes.status === 200) {
        totalValidImages++;
      } else {
        console.error(`❌ FAIL: Auction "${a.title}" image at ${resolvedUrl} returned HTTP ${imgRes.status}`);
        totalHttpFailures++;
      }
    }
  }

  console.log('\n========================================================');
  console.log(`AUCTION DATA FLOW SUMMARY:`);
  console.log(`Total Auctions Checked: ${auctions.length}`);
  console.log(`Valid HTTP 200 Product Images: ${totalValidImages}`);
  console.log(`Clean Fallbacks (No Image): ${totalFallbacks}`);
  console.log(`HTTP Image Failures (404/500): ${totalHttpFailures}`);
  console.log('========================================================\n');

  if (totalHttpFailures > 0) {
    process.exit(1);
  }
}

testAllAuctionsDataFlow().catch((err) => {
  console.error('Fatal error testing auction data flow:', err);
  process.exit(1);
});
