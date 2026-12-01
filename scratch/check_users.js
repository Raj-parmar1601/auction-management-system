const path = require('path');
const backendDir = 'c:/Users/prutv/OneDrive/Desktop/auction-project/backend';
const mongoose = require(path.join(backendDir, 'node_modules/mongoose'));
const dotenv = require(path.join(backendDir, 'node_modules/dotenv'));

dotenv.config({ path: path.join(backendDir, '.env') });

const User = require(path.join(backendDir, 'models/User'));

const checkUsers = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auction_trust_platform';
  await mongoose.connect(mongoUri);

  const admin = await User.findOne({ role: 'ADMIN' }).lean();
  console.log('Admin:', admin ? { id: admin._id, email: admin.email, name: admin.name } : 'None');

  const seller = await User.findById('6aae1cfd3d91d8f96e65ab8a').lean();
  console.log('Seller of CHESS BOARD:', seller ? { id: seller._id, email: seller.email, name: seller.name } : 'None');

  await mongoose.disconnect();
};

checkUsers().catch(console.error);
