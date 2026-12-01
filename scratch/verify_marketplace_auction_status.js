const path = require('path');
const mongoose = require(path.join(__dirname, '../backend/node_modules/mongoose'));
const dotenv = require(path.join(__dirname, '../backend/node_modules/dotenv'));
dotenv.config({ path: path.join(__dirname, '../backend/.env') });

const User = require(path.join(__dirname, '../backend/models/User'));
const Product = require(path.join(__dirname, '../backend/models/Product'));
const Auction = require(path.join(__dirname, '../backend/models/Auction'));

function calculateStatus(auction) {
  if (!auction) return 'NO_AUCTION';
  const startVal = auction.startTime || auction.startDate;
  const endVal = auction.endTime || auction.endDate;
  if (!startVal || !endVal) return 'NO_AUCTION';

  const now = Date.now();
  const start = new Date(startVal).getTime();
  const end = new Date(endVal).getTime();
  if (isNaN(start) || isNaN(end)) return 'NO_AUCTION';

  if (now < start) return 'ON_SCHEDULE';
  if (now >= start && now < end) return 'LIVE';
  return 'ENDED';
}

async function verifyMarketplaceAuctionStatus() {
  console.log('--- STARTING MARKETPLACE AUCTION STATUS VERIFICATION ---');
  await mongoose.connect(process.env.MONGO_URI);

  let seller = await User.findOne({ role: 'SELLER' });
  if (!seller) {
    console.error('No seller user found in DB');
    process.exit(1);
  }

  const now = new Date();

  // Create 4 test products for Marketplace
  let p1 = await Product.create({
    title: 'Marketplace Product - Live Auction',
    description: 'Test product for marketplace live auction verification',
    category: 'Electronics',
    images: ['/uploads/products/default.jpg'],
    condition: 'GOOD',
    location: 'Delhi',
    seller: seller._id,
    status: 'APPROVED'
  });

  let a1 = await Auction.create({
    title: 'Marketplace Live Auction',
    product: p1._id,
    seller: seller._id,
    startingPrice: 5000,
    startDate: new Date(now.getTime() - 1800 * 1000), // 30m ago
    endDate: new Date(now.getTime() + 1800 * 1000),   // 30m future
    status: 'LIVE',
    isPublished: true
  });

  let p2 = await Product.create({
    title: 'Marketplace Product - Scheduled Auction',
    description: 'Test product for marketplace scheduled auction verification',
    category: 'Electronics',
    images: ['/uploads/products/default.jpg'],
    condition: 'GOOD',
    location: 'Delhi',
    seller: seller._id,
    status: 'APPROVED'
  });

  let a2 = await Auction.create({
    title: 'Marketplace Scheduled Auction',
    product: p2._id,
    seller: seller._id,
    startingPrice: 3000,
    startDate: new Date(now.getTime() + 3600 * 1000), // 1h future
    endDate: new Date(now.getTime() + 7200 * 1000),   // 2h future
    status: 'SCHEDULED',
    isPublished: true
  });

  let p3 = await Product.create({
    title: 'Marketplace Product - Ended Auction',
    description: 'Test product for marketplace ended auction verification',
    category: 'Electronics',
    images: ['/uploads/products/default.jpg'],
    condition: 'GOOD',
    location: 'Delhi',
    seller: seller._id,
    status: 'APPROVED'
  });

  let a3 = await Auction.create({
    title: 'Marketplace Ended Auction',
    product: p3._id,
    seller: seller._id,
    startingPrice: 2000,
    startDate: new Date(now.getTime() - 7200 * 1000), // 2h ago
    endDate: new Date(now.getTime() - 3600 * 1000),   // 1h ago
    status: 'ENDED',
    isPublished: true
  });

  let p4 = await Product.create({
    title: 'Marketplace Product - No Auction',
    description: 'Test product for marketplace no auction verification',
    category: 'Electronics',
    images: ['/uploads/products/default.jpg'],
    condition: 'GOOD',
    location: 'Delhi',
    seller: seller._id,
    status: 'APPROVED'
  });

  console.log('Created 4 marketplace test products and auctions.');

  // Test getApprovedProducts controller
  const getApprovedProductsFn = require(path.join(__dirname, '../backend/controllers/productController')).getApprovedProducts;
  let responseData = null;
  const req = { query: {} };
  const res = {
    status: (code) => ({
      json: (data) => { responseData = data; return data; }
    })
  };
  await getApprovedProductsFn(req, res);

  console.log('Marketplace API Response products count:', responseData.products.length);

  const fetchedP1 = responseData.products.find(p => p._id.toString() === p1._id.toString());
  const fetchedP2 = responseData.products.find(p => p._id.toString() === p2._id.toString());
  const fetchedP3 = responseData.products.find(p => p._id.toString() === p3._id.toString());
  const fetchedP4 = responseData.products.find(p => p._id.toString() === p4._id.toString());

  console.log('Marketplace Live Product:', {
    hasAuction: !!fetchedP1.auction,
    calculatedStatus: calculateStatus(fetchedP1.auction),
    condition: fetchedP1.condition
  });

  console.log('Marketplace Scheduled Product:', {
    hasAuction: !!fetchedP2.auction,
    calculatedStatus: calculateStatus(fetchedP2.auction),
    condition: fetchedP2.condition
  });

  console.log('Marketplace Ended Product:', {
    hasAuction: !!fetchedP3.auction,
    calculatedStatus: calculateStatus(fetchedP3.auction),
    condition: fetchedP3.condition
  });

  console.log('Marketplace No Auction Product:', {
    hasAuction: !!fetchedP4.auction,
    calculatedStatus: calculateStatus(fetchedP4.auction),
    condition: fetchedP4.condition
  });

  // Assertions
  if (calculateStatus(fetchedP1.auction) !== 'LIVE') throw new Error('Live product should be LIVE');
  if (calculateStatus(fetchedP2.auction) !== 'ON_SCHEDULE') throw new Error('Scheduled product should be ON_SCHEDULE');
  if (calculateStatus(fetchedP3.auction) !== 'ENDED') throw new Error('Ended product should be ENDED');
  if (calculateStatus(fetchedP4.auction) !== 'NO_AUCTION') throw new Error('No auction product should be NO_AUCTION');

  if (fetchedP1.condition !== 'GOOD' || fetchedP4.condition !== 'GOOD') {
    throw new Error('Product condition in DB must be preserved as GOOD');
  }

  // Regression check: getMyProducts for Seller Inventory
  const getMyProductsFn = require(path.join(__dirname, '../backend/controllers/productController')).getMyProducts;
  let sellerResData = null;
  const sellerReq = { user: seller, query: {} };
  const sellerRes = {
    status: (code) => ({
      json: (data) => { sellerResData = data; return data; }
    })
  };
  await getMyProductsFn(sellerReq, sellerRes);

  const sellerP1 = sellerResData.products.find(p => p._id.toString() === p1._id.toString());
  if (!sellerP1 || !sellerP1.auction) {
    throw new Error('Seller Inventory regression check failed: auction missing from product!');
  }
  console.log('Seller Inventory Regression Check: PASSED');

  // Clean up
  await Product.deleteMany({ _id: { $in: [p1._id, p2._id, p3._id, p4._id] } });
  await Auction.deleteMany({ _id: { $in: [a1._id, a2._id, a3._id] } });

  console.log('Cleaned up marketplace test products & auctions.');
  console.log('--- MARKETPLACE AUCTION STATUS VERIFICATION PASSED ---');

  await mongoose.connection.close();
}

verifyMarketplaceAuctionStatus().catch(err => {
  console.error('Error verifying marketplace auction status:', err);
  process.exit(1);
});
