/**
 * Targeted Authentication & Login Fix Verification Test Suite
 * AuctionTrust Platform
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

async function runLoginTests() {
  console.log('========================================================');
  console.log('AUTHENTICATION & LOGIN FIX VERIFICATION TESTS');
  console.log('========================================================\n');

  try {
    const rand = Math.floor(Math.random() * 1000000);
    const testEmail = `login_test_${rand}@example.com`;
    const testPassword = 'Password123!';

    // 1. Register a new user (SELLER)
    const regRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Login Test User ${rand}`,
        email: testEmail,
        password: testPassword,
        role: 'SELLER',
        phone: '9988776655',
      }),
    });
    const regData = await regRes.json();
    assert(regRes.status === 201, 'New user registered successfully (HTTP 201)');

    // 2. Successful Login with valid credentials
    const loginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: testPassword,
      }),
    });
    const loginData = await loginRes.json();
    assert(loginRes.status === 200, 'Valid login returns HTTP 200');
    assert(loginData.success === true, 'Response has success: true');
    assert(loginData.token && typeof loginData.token === 'string', 'Valid JWT token returned');
    assert(loginData.user && loginData.user.email === testEmail, 'User profile returned in response');
    assert(loginData.user.password === undefined, 'Password is NEVER returned in login response');
    assert(loginData.user.role === 'SELLER', 'Role is correctly preserved');

    // 3. Login with Wrong Password (MUST return HTTP 401, NOT 500)
    const wrongPassRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: 'WrongPassword999!',
      }),
    });
    const wrongPassData = await wrongPassRes.json();
    assert(wrongPassRes.status === 401, 'Wrong password returns HTTP 401 (Not 500)');
    assert(wrongPassData.success === false, 'Wrong password has success: false');
    assert(wrongPassData.message === 'Invalid email or password', 'Correct error message for wrong password');

    // 4. Login with Unknown / Non-existent Email (MUST return HTTP 401, NOT 500)
    const unknownEmailRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: `non_existent_${rand}@example.com`,
        password: testPassword,
      }),
    });
    const unknownEmailData = await unknownEmailRes.json();
    assert(unknownEmailRes.status === 401, 'Unknown email returns HTTP 401 (Not 500)');
    assert(unknownEmailData.success === false, 'Unknown email has success: false');

    // 5. Login with invalid payload types (e.g. object passed as email)
    const badTypeRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: { user: 'malformed_object' },
        password: testPassword,
      }),
    });
    const badTypeData = await badTypeRes.json();
    assert(badTypeRes.status === 400, 'Non-string email returns HTTP 400 (Not 500)');

    // 6. Login with missing fields
    const missingFieldRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail }),
    });
    assert(missingFieldRes.status === 400, 'Missing password returns HTTP 400');

    // 7. Seeded Admin Login
    const adminLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@auction.com',
        password: 'Admin@12345',
      }),
    });
    const adminLoginData = await adminLoginRes.json();
    assert(adminLoginRes.status === 200, 'Admin login returns HTTP 200');
    assert(adminLoginData.user?.role === 'ADMIN', 'Admin role returned');

    // 8. Buyer Registration and Login
    const buyerEmail = `buyer_login_${rand}@example.com`;
    await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Buyer Login ${rand}`,
        email: buyerEmail,
        password: testPassword,
        role: 'BUYER',
      }),
    });
    const buyerLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: buyerEmail,
        password: testPassword,
      }),
    });
    const buyerLoginData = await buyerLoginRes.json();
    assert(buyerLoginRes.status === 200, 'Buyer login returns HTTP 200');
    assert(buyerLoginData.user?.role === 'BUYER', 'Buyer role returned');

    // 9. Session Verification with /api/auth/me
    const meRes = await fetch(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${buyerLoginData.token}` },
    });
    const meData = await meRes.json();
    assert(meRes.status === 200, 'GET /api/auth/me returns HTTP 200 with Bearer token');
    assert(meData.user?.email === buyerEmail, 'Session verified with correct user details');

  } catch (err) {
    console.error('Fatal test exception in login verification:', err);
    failed++;
  }

  console.log('\n========================================================');
  console.log(`LOGIN FIX VERIFICATION SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log('========================================================\n');

  process.exit(failed > 0 ? 1 : 0);
}

runLoginTests();
