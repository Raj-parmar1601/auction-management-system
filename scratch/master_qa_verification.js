const path = require('path');
const fs = require('fs');
const backendDir = 'c:/Users/prutv/OneDrive/Desktop/auction-project/backend';
const frontendDir = 'c:/Users/prutv/OneDrive/Desktop/auction-project/frontend';
const mongoose = require(path.join(backendDir, 'node_modules/mongoose'));
const dotenv = require(path.join(backendDir, 'node_modules/dotenv'));

dotenv.config({ path: path.join(backendDir, '.env') });

const API_BASE = 'http://localhost:5000/api';

async function runMasterQA() {
  console.log('========================================================');
  console.log('AUCTIONTRUST PLATFORM — MASTER QA & COMPLIANCE SUITE');
  console.log('========================================================\n');

  let passed = 0;
  let failed = 0;

  const assert = (cond, title, details = '') => {
    if (cond) {
      console.log(`✅ PASS: ${title}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${title} ${details ? `(${details})` : ''}`);
      failed++;
    }
  };

  // 1. Health check
  try {
    const healthRes = await fetch(`${API_BASE}/health`);
    const healthData = await healthRes.json();
    assert(healthRes.status === 200 && healthData.success, 'Backend Health Endpoint (GET /api/health returns HTTP 200)');
    assert(healthData.message?.includes('Auction & Trust Platform'), 'Health Endpoint identifies service accurately');
  } catch (err) {
    assert(false, 'Backend Health Endpoint', err.message);
  }

  // 2. Database schema & collections check
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auction_trust_platform';
  await mongoose.connect(mongoUri);

  try {
    const collections = (await mongoose.connection.db.listCollections().toArray()).map((c) => c.name);
    console.log(`\nActive MongoDB Collections (${collections.length}):`, collections.join(', '));

    const expectedCollections = ['users', 'products', 'auctions', 'bids', 'transactions', 'reviews', 'disputes', 'disputeresponses'];
    for (const col of expectedCollections) {
      assert(collections.includes(col), `MongoDB collection '${col}' exists and initialized`);
    }

    // Verify Models
    const User = require(path.join(backendDir, 'models/User'));
    const Product = require(path.join(backendDir, 'models/Product'));
    const Auction = require(path.join(backendDir, 'models/Auction'));
    const Transaction = require(path.join(backendDir, 'models/Transaction'));
    const Dispute = require(path.join(backendDir, 'models/Dispute'));

    const trxSchemaPaths = Object.keys(Transaction.schema.paths);
    assert(!trxSchemaPaths.includes('paymentMethod'), 'Transaction schema strictly does NOT have paymentMethod');
    assert(!trxSchemaPaths.includes('paymentStatus'), 'Transaction schema strictly does NOT have paymentStatus');
    assert(!trxSchemaPaths.includes('paymentGateway'), 'Transaction schema strictly does NOT have paymentGateway');
    assert(trxSchemaPaths.includes('transactionStatus'), 'Transaction schema has transactionStatus');
    assert(trxSchemaPaths.includes('buyerSnapshot'), 'Transaction schema has immutable buyerSnapshot');
    assert(trxSchemaPaths.includes('sellerSnapshot'), 'Transaction schema has immutable sellerSnapshot');

    // Check Dispute Schema
    const disputeSchemaPaths = Object.keys(Dispute.schema.paths);
    assert(disputeSchemaPaths.includes('disputeId'), 'Dispute schema contains disputeId tracking identifier');
    assert(disputeSchemaPaths.includes('status'), 'Dispute schema contains status field');
    assert(disputeSchemaPaths.includes('resolution.decision'), 'Dispute schema contains resolution.decision field');
    assert(disputeSchemaPaths.includes('resolution.note'), 'Dispute schema contains resolution.note field');
    assert(disputeSchemaPaths.includes('trustPenalized'), 'Dispute schema contains idempotency flag trustPenalized');

  } catch (err) {
    assert(false, 'Database Schema Integrity Check', err.message);
  } finally {
    await mongoose.connection.close();
  }

  // 3. Zero Payment Codebase Audit
  console.log('\n--- Zero Payment Codebase Audit ---');
  const forbiddenPatterns = [
    /paymentMethod/i,
    /paymentStatus/i,
    /stripe/i,
    /razorpay/i,
    /paypal/i,
    /upi_payment/i,
    /credit_card_gateway/i,
    /wallet_balance/i,
    /checkout_session/i,
  ];

  const scanDir = (dir, extFilter = ['.js', '.jsx']) => {
    let files = [];
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== 'node_modules' && entry.name !== '.git' && entry.name !== 'dist' && entry.name !== 'scratch') {
          files = files.concat(scanDir(fullPath, extFilter));
        }
      } else if (extFilter.includes(path.extname(entry.name))) {
        files.push(fullPath);
      }
    }
    return files;
  };

  const backendSourceFiles = scanDir(path.join(backendDir));
  const frontendSourceFiles = scanDir(path.join(frontendDir, 'src'));
  const allSourceFiles = [...backendSourceFiles, ...frontendSourceFiles];

  let paymentViolations = [];
  for (const file of allSourceFiles) {
    const content = fs.readFileSync(file, 'utf8');
    for (const pattern of forbiddenPatterns) {
      if (pattern.test(content)) {
        paymentViolations.push({ file: path.relative(path.join(backendDir, '..'), file), pattern: pattern.toString() });
      }
    }
  }

  assert(paymentViolations.length === 0, 'Zero payment terms found in production source files', JSON.stringify(paymentViolations));

  console.log('\n========================================');
  console.log(`MASTER QA SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log('========================================\n');

  process.exit(failed > 0 ? 1 : 0);
}

runMasterQA();
