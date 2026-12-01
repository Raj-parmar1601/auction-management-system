const path = require('path');
const mongoose = require(path.join(__dirname, '../backend/node_modules/mongoose'));
const dotenv = require(path.join(__dirname, '../backend/node_modules/dotenv'));
dotenv.config({ path: path.join(__dirname, '../backend/.env') });

const User = require(path.join(__dirname, '../backend/models/User'));

async function fixAdminPassword() {
  await mongoose.connect(process.env.MONGO_URI);
  const admin = await User.findOne({ email: 'admin@auction.com' });
  if (admin) {
    admin.password = 'Admin@12345';
    await admin.save();
    console.log('✓ Admin password reset successfully to Admin@12345');
  } else {
    console.error('Admin user not found');
  }
  await mongoose.connection.close();
}

fixAdminPassword();
