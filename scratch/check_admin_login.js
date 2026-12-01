const path = require('path');
const mongoose = require(path.join(__dirname, '../backend/node_modules/mongoose'));
const dotenv = require(path.join(__dirname, '../backend/node_modules/dotenv'));
dotenv.config({ path: path.join(__dirname, '../backend/.env') });

const User = require(path.join(__dirname, '../backend/models/User'));

async function checkAdmin() {
  await mongoose.connect(process.env.MONGO_URI);
  const admin = await User.findOne({ role: 'ADMIN' });
  console.log('Preserved Admin:', { id: admin._id, name: admin.name, email: admin.email, role: admin.role });
  
  const loginRes = await fetch('http://localhost:5000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: admin.email, password: 'Admin@12345' })
  });
  const loginData = await loginRes.json();
  console.log('Login Response:', { status: loginRes.status, success: loginData.success, token: loginData.token ? 'VALID_JWT' : 'NONE', user: loginData.user });

  if (loginData.token) {
    const pRes = await fetch('http://localhost:5000/api/admin/products', {
      headers: { Authorization: `Bearer ${loginData.token}` }
    });
    const pData = await pRes.json();
    console.log('GET /api/admin/products -> total:', pData.pagination?.total);

    const aRes = await fetch('http://localhost:5000/api/admin/analytics/overview', {
      headers: { Authorization: `Bearer ${loginData.token}` }
    });
    const aData = await aRes.json();
    console.log('GET /api/admin/analytics/overview -> analytics:', aData.analytics?.users);
  }

  await mongoose.connection.close();
}

checkAdmin();
