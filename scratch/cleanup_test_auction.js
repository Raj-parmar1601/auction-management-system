const path = require('path');
const backendDir = 'c:/Users/prutv/OneDrive/Desktop/auction-project/backend';
const mongoose = require(path.join(backendDir, 'node_modules/mongoose'));
const dotenv = require(path.join(backendDir, 'node_modules/dotenv'));

dotenv.config({ path: path.join(backendDir, '.env') });

const Auction = require(path.join(backendDir, 'models/Auction'));

const cleanup = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auction_trust_platform';
  await mongoose.connect(mongoUri);

  await Auction.findByIdAndDelete('6abb42dacbd7f4bc0557e9e3');
  console.log('✓ Cleaned up test auction 6abb42dacbd7f4bc0557e9e3');

  await mongoose.disconnect();
};

cleanup().catch(console.error);
