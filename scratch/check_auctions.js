const mongoose = require('../backend/node_modules/mongoose');
const path = require('path');
require('../backend/node_modules/dotenv').config({ path: path.join(__dirname, '../backend/.env') });

const Auction = require('../backend/models/Auction');
const Product = require('../backend/models/Product');

async function test() {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auctiontrust');
    const auctions = await Auction.find({ isPublished: true, isDeleted: { $ne: true } }).populate('product');
    console.log('Total published auctions:', auctions.length);
    auctions.forEach((a) => {
      console.log(
        '- Auction ID:',
        a._id,
        '| Status:',
        a.status,
        '| Auction Title:',
        a.title,
        '| Product Title:',
        a.product ? a.product.title : 'N/A'
      );
    });
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await mongoose.disconnect();
  }
}
test();
