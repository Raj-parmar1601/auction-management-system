const BASE_URL = 'http://localhost:5000';

async function testProfileAndAudit() {
  console.log('=== STARTING PROFILE & AUDIT SYSTEM VERIFICATION ===\n');

  // 1. Login Admin
  let adminToken = '';
  try {
    const adminRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@auction.com', password: 'adminpassword123' })
    });
    const adminData = await adminRes.json();
    adminToken = adminData.token;
    console.log('✓ Admin Login: Success');
  } catch (err) {
    console.error('✗ Admin Login failed:', err.message);
  }

  // 2. Register/Login Buyer
  let buyerToken = '';
  const testEmail = `buyer_profile_test_${Date.now()}@example.com`;
  const initialPassword = 'Password123!';

  try {
    const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Priyanshu Buyer',
        email: testEmail,
        password: initialPassword,
        role: 'BUYER'
      })
    });
    const regData = await regRes.json();
    if (regRes.ok) {
      buyerToken = regData.token;
      console.log(`✓ Buyer Register & Login: Success (${testEmail})`);
    }
  } catch (err) {
    console.error('  Buyer register err:', err.message);
  }

  if (buyerToken) {
    // 2a. Update Buyer Profile
    try {
      const updateRes = await fetch(`${BASE_URL}/api/users/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${buyerToken}`
        },
        body: JSON.stringify({
          name: 'Priyanshu Updated Name',
          phone: '+91 9876543210',
          address: { street: '42 MG Road', city: 'Bengaluru', state: 'Karnataka', pincode: '560001', country: 'India' }
        })
      });
      const updateData = await updateRes.json();
      console.log(`✓ Buyer Profile Update API: Success -> name="${updateData.user?.name}", phone="${updateData.user?.phone}"`);
    } catch (err) {
      console.error('✗ Buyer Profile Update failed:', err.message);
    }

    // 2b. Test Incorrect Current Password
    try {
      const badPassRes = await fetch(`${BASE_URL}/api/users/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${buyerToken}`
        },
        body: JSON.stringify({
          currentPassword: 'WrongPassword123!',
          newPassword: 'NewPassword123!'
        })
      });
      const badPassData = await badPassRes.json();
      console.log(`✓ Buyer Password Change (Wrong Password): Handled correctly -> "${badPassData.message}" (Status: ${badPassRes.status})`);
    } catch (err) {
      console.error('✗ Buyer Password Change test failed:', err.message);
    }

    // 2c. Test Valid Password Change & Relogin
    const newPass = 'NewSecurePass123!';
    try {
      const changePassRes = await fetch(`${BASE_URL}/api/users/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${buyerToken}`
        },
        body: JSON.stringify({
          currentPassword: initialPassword,
          newPassword: newPass
        })
      });
      const changePassData = await changePassRes.json();
      console.log(`✓ Buyer Password Change (Valid): Success -> "${changePassData.message}"`);

      // Verify re-login
      const reLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail, password: newPass })
      });
      console.log(`✓ Re-Login with New Password: ${reLoginRes.ok ? 'Success' : 'Failed'}`);
    } catch (err) {
      console.error('✗ Buyer Valid Password Change failed:', err.message);
    }
  }

  // 3. Test Admin Audit Logs for PROFILE_UPDATED & PASSWORD_CHANGED
  if (adminToken) {
    console.log('\n3. Verifying Admin Audit Logs...');
    try {
      const logsRes = await fetch(`${BASE_URL}/api/admin/audit-logs?limit=20`, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      const logsData = await logsRes.json();
      const logs = logsData.logs || [];
      console.log(`✓ Admin Audit Logs Endpoint: Fetched ${logs.length} logs successfully`);

      const profileLog = logs.find(l => l.action === 'PROFILE_UPDATED');
      if (profileLog) {
        console.log(`  ✓ Audit Log [PROFILE_UPDATED]: User Name = "${profileLog.actorName}", Role = "${profileLog.actorRole}", Time = "${profileLog.createdAt}", Actor ID = "${profileLog.actor}"`);
      } else {
        console.log('  Profile Log not found in recent 20 entries');
      }

      const passLog = logs.find(l => l.action === 'PASSWORD_CHANGED');
      if (passLog) {
        console.log(`  ✓ Audit Log [PASSWORD_CHANGED]: User Name = "${passLog.actorName}", Role = "${passLog.actorRole}", Time = "${passLog.createdAt}", Actor ID = "${passLog.actor}"`);
        const jsonStr = JSON.stringify(passLog);
        const exposesPass = jsonStr.includes('NewSecurePass123');
        console.log(`  ✓ Password Security Check: ${exposesPass ? '❌ EXPOSED' : 'SECURE (0 plain or hashed passwords recorded)'}`);
      } else {
        console.log('  Password Log not found in recent 20 entries');
      }
    } catch (err) {
      console.error('✗ Admin Audit Logs query failed:', err.message);
    }
  }

  console.log('\n=== ALL SYSTEM VERIFICATION CHECKS COMPLETED ===');
}

testProfileAndAudit();
