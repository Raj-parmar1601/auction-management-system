const mongoose = require('../backend/node_modules/mongoose');
const path = require('path');
require('../backend/node_modules/dotenv').config({ path: path.join(__dirname, '../backend/.env') });

const Auction = require('../backend/models/Auction');
const Product = require('../backend/models/Product');

async function testSearch(searchTerm, status = '') {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auctiontrust');

    const filter = {
      isPublished: true,
      isDeleted: { $ne: true },
      offlineSold: { $ne: true },
    };

    if (status) {
      filter.status = status.toUpperCase();
    } else {
      filter.status = { $in: ['LIVE', 'SCHEDULED', 'ENDED'] };
    }

    if (searchTerm && searchTerm.trim()) {
      const safeSearch = searchTerm.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const searchRegex = new RegExp(safeSearch, 'i');

      const matchingProducts = await Product.find({
        $or: [
          { title: searchRegex },
          { description: searchRegex },
          { brand: searchRegex },
          { model: searchRegex },
          { category: searchRegex },
          { subCategory: searchRegex },
        ],
      }).select('_id').lean();

      const pIds = matchingProducts.map((p) => p._id);

      filter.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { product: { $in: pIds } },
      ];
    }

    const auctions = await Auction.find(filter).populate('product');
    console.log(`\nSearch: "${searchTerm}" | Status: "${status || 'ALL'}" -> Found ${auctions.length} auctions:`);
    auctions.forEach((a) => {
      console.log(` - [${a.status}] Auction Title: "${a.title}" | Product: "${a.product ? a.product.title : 'N/A'}"`);
    });
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await mongoose.disconnect();
  }
}

async function runAllTests() {
  await testSearch('Vintage Mechanical Wristwatch');
  await testSearch('Wristwatch');
  await testSearch('maruti');
  await testSearch('');
}

runAllTests();
