const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

const run = async () => {
  try {
    const jwt = require('jsonwebtoken');
    const User = require('./models/User');
    const mongoose = require('mongoose');

    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auction_trust_platform');
    const admin = await User.findOne({ role: 'ADMIN' });
    if (!admin) {
      console.log('No admin user found');
      process.exit(1);
    }

    const token = jwt.sign({ userId: admin._id }, process.env.JWT_SECRET || 'auction_trust_super_secret_jwt_key_2026_phase2', { expiresIn: '1d' });

    console.log('Testing GET http://localhost:5000/api/admin/analytics/overview?dateRange=30d...');
    const res = await fetch('http://localhost:5000/api/admin/analytics/overview?dateRange=30d', {
      headers: { Authorization: `Bearer ${token}` },
    });

    console.log(`HTTP Status: ${res.status}`);
    const data = await res.json();
    console.log('HTTP Response JSON:');
    console.log(JSON.stringify(data, null, 2));

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('HTTP Test error (is backend server running?):', err.message);
    process.exit(1);
  }
};

run();
