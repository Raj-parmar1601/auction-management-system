const path = require('path');
const mongoose = require(path.join(__dirname, '../backend/node_modules/mongoose'));
const dotenv = require(path.join(__dirname, '../backend/node_modules/dotenv'));
dotenv.config({ path: path.join(__dirname, '../backend/.env') });

const User = require(path.join(__dirname, '../backend/models/User'));
const Product = require(path.join(__dirname, '../backend/models/Product'));
const Auction = require(path.join(__dirname, '../backend/models/Auction'));

async function verifyAuctionCategories() {
  console.log('--- STARTING AUCTION CATEGORY RESTRICTION VERIFICATION ---');
  await mongoose.connect(process.env.MONGO_URI);

  const { CATEGORIES, AUCTION_CATEGORIES, AUCTION_CATEGORY_STRUCTURE } = require(path.join(__dirname, '../frontend/src/constants/categories'));

  console.log('Global Marketplace Categories:', CATEGORIES);
  console.log('Auction Specific Categories:', AUCTION_CATEGORIES);

  // Assert Marketplace categories are unchanged
  if (CATEGORIES.length !== 9) throw new Error('Marketplace categories were modified! Must keep all 9 categories.');
  if (!CATEGORIES.includes('Sports') || !CATEGORIES.includes('Fashion')) throw new Error('Sports & Fashion must remain in Marketplace categories!');

  // Assert Auction categories strictly contain 5 categories
  const expectedAuctionCats = ['Electronics', 'Vehicles', 'Collectibles', 'Books', 'Other'];
  if (AUCTION_CATEGORIES.length !== 5) throw new Error('AUCTION_CATEGORIES must contain exactly 5 categories.');
  expectedAuctionCats.forEach(cat => {
    if (!AUCTION_CATEGORIES.includes(cat)) throw new Error(`Missing expected auction category: ${cat}`);
  });

  // Assert removed categories are NOT in AUCTION_CATEGORIES
  const removedCats = ['Sports', 'Fashion', 'Home & Garden', 'Furniture'];
  removedCats.forEach(cat => {
    if (AUCTION_CATEGORIES.includes(cat)) throw new Error(`Category '${cat}' should NOT be in AUCTION_CATEGORIES!`);
    if (AUCTION_CATEGORY_STRUCTURE[cat]) throw new Error(`Category '${cat}' subcategories should NOT be in AUCTION_CATEGORY_STRUCTURE!`);
  });

  console.log('Frontend Categories Assertions: PASSED');

  // Backend validation check
  let seller = await User.findOne({ role: 'SELLER' });
  const now = new Date();

  // Create allowed category product (Electronics)
  let pAllowed = await Product.create({
    title: 'Test Electronics for Auction',
    description: 'Electronics product test description',
    category: 'Electronics',
    images: ['/uploads/products/default.jpg'],
    condition: 'GOOD',
    location: 'Mumbai',
    seller: seller._id,
    status: 'APPROVED'
  });

  // Create disallowed category product (Sports)
  let pDisallowed = await Product.create({
    title: 'Test Sports item for Auction',
    description: 'Sports product test description',
    category: 'Sports',
    images: ['/uploads/products/default.jpg'],
    condition: 'GOOD',
    location: 'Mumbai',
    seller: seller._id,
    status: 'APPROVED'
  });

  const createAuctionFn = require(path.join(__dirname, '../backend/controllers/auctionController')).createAuction;

  // Test creating auction for Sports item -> Expected HTTP 400
  let disallowedError = null;
  const reqDisallowed = {
    user: seller,
    body: {
      title: 'Disallowed Sports Auction',
      productId: pDisallowed._id.toString(),
      startingPrice: 1000,
      startDate: new Date(now.getTime() + 3600 * 1000),
      endDate: new Date(now.getTime() + 7200 * 1000)
    }
  };
  const resDisallowed = {
    status: (code) => ({
      json: (data) => {
        if (code === 400) disallowedError = data;
        return data;
      }
    })
  };
  await createAuctionFn(reqDisallowed, resDisallowed);

  console.log('Disallowed Category Rejection Response:', disallowedError);
  if (!disallowedError || !disallowedError.message.includes('cannot be created for product category')) {
    throw new Error('Backend did not return HTTP 400 for disallowed auction category!');
  }

  // Test creating auction for Electronics item -> Expected Success
  let allowedSuccess = null;
  const reqAllowed = {
    user: seller,
    body: {
      title: 'Allowed Electronics Auction',
      productId: pAllowed._id.toString(),
      startingPrice: 2000,
      startDate: new Date(now.getTime() + 3600 * 1000),
      endDate: new Date(now.getTime() + 7200 * 1000)
    }
  };
  const resAllowed = {
    status: (code) => ({
      json: (data) => {
        if (code === 201) allowedSuccess = data;
        return data;
      }
    })
  };
  await createAuctionFn(reqAllowed, resAllowed);

  console.log('Allowed Category Success Response:', { success: allowedSuccess?.success, auctionId: allowedSuccess?.auction?._id });
  if (!allowedSuccess || !allowedSuccess.success) {
    throw new Error('Backend failed to create auction for allowed category!');
  }

  // Cleanup test items
  await Product.deleteMany({ _id: { $in: [pAllowed._id, pDisallowed._id] } });
  if (allowedSuccess?.auction?._id) {
    await Auction.deleteOne({ _id: allowedSuccess.auction._id });
  }

  console.log('Cleaned up verification records.');
  console.log('--- ALL AUCTION CATEGORY RESTRICTION VERIFICATIONS PASSED ---');

  await mongoose.connection.close();
}

verifyAuctionCategories().catch(err => {
  console.error('Error verifying auction categories:', err);
  process.exit(1);
});
