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

async function verifyInventoryAuctionStatus() {
  console.log('--- STARTING INVENTORY AUCTION STATUS VERIFICATION ---');
  await mongoose.connect(process.env.MONGO_URI);

  // 1. Find or create test seller
  let seller = await User.findOne({ role: 'SELLER' });
  if (!seller) {
    console.error('No seller user found in DB');
    process.exit(1);
  }

  // 2. Setup test products & auctions
  const now = new Date();
  
  // Product 1: Scheduled Auction
  let p1 = await Product.create({
    title: 'Test Product - Scheduled Auction',
    description: 'Test product description for scheduled auction',
    category: 'Electronics',
    images: ['/uploads/products/default.jpg'],
    condition: 'GOOD',
    location: 'Mumbai',
    seller: seller._id,
    status: 'APPROVED'
  });

  let a1 = await Auction.create({
    title: 'Scheduled Test Auction',
    product: p1._id,
    seller: seller._id,
    startingPrice: 1000,
    startDate: new Date(now.getTime() + 3600 * 1000), // 1 hour in future
    endDate: new Date(now.getTime() + 7200 * 1000),   // 2 hours in future
    status: 'SCHEDULED',
    isPublished: true
  });

  // Product 2: Live Auction
  let p2 = await Product.create({
    title: 'Test Product - Live Auction',
    description: 'Test product description for live auction',
    category: 'Electronics',
    images: ['/uploads/products/default.jpg'],
    condition: 'GOOD',
    location: 'Mumbai',
    seller: seller._id,
    status: 'APPROVED'
  });

  let a2 = await Auction.create({
    title: 'Live Test Auction',
    product: p2._id,
    seller: seller._id,
    startingPrice: 2000,
    startDate: new Date(now.getTime() - 3600 * 1000), // 1 hour in past
    endDate: new Date(now.getTime() + 3600 * 1000),   // 1 hour in future
    status: 'LIVE',
    isPublished: true
  });

  // Product 3: Ended Auction
  let p3 = await Product.create({
    title: 'Test Product - Ended Auction',
    description: 'Test product description for ended auction',
    category: 'Electronics',
    images: ['/uploads/products/default.jpg'],
    condition: 'GOOD',
    location: 'Mumbai',
    seller: seller._id,
    status: 'APPROVED'
  });

  let a3 = await Auction.create({
    title: 'Ended Test Auction',
    product: p3._id,
    seller: seller._id,
    startingPrice: 1500,
    startDate: new Date(now.getTime() - 7200 * 1000), // 2 hours in past
    endDate: new Date(now.getTime() - 3600 * 1000),   // 1 hour in past
    status: 'ENDED',
    isPublished: true
  });

  // Product 4: No Auction
  let p4 = await Product.create({
    title: 'Test Product - No Auction',
    description: 'Test product description without any auction',
    category: 'Electronics',
    images: ['/uploads/products/default.jpg'],
    condition: 'GOOD',
    location: 'Mumbai',
    seller: seller._id,
    status: 'APPROVED'
  });

  console.log('Created 4 test products with various auction states.');

  // Verify backend controller directly
  const getMyProductsFn = require(path.join(__dirname, '../backend/controllers/productController')).getMyProducts;
  let responseData = null;
  const req = { user: seller, query: {} };
  const res = {
    status: (code) => ({
      json: (data) => { responseData = data; return data; }
    })
  };
  await getMyProductsFn(req, res);

  console.log('API Response count:', responseData.count);

  const fetchedP1 = responseData.products.find(p => p._id.toString() === p1._id.toString());
  const fetchedP2 = responseData.products.find(p => p._id.toString() === p2._id.toString());
  const fetchedP3 = responseData.products.find(p => p._id.toString() === p3._id.toString());
  const fetchedP4 = responseData.products.find(p => p._id.toString() === p4._id.toString());

  console.log('P1 (Scheduled):', {
    hasAuction: !!fetchedP1.auction,
    startDate: fetchedP1.auction?.startDate,
    endDate: fetchedP1.auction?.endDate,
    calculatedStatus: calculateStatus(fetchedP1.auction),
    condition: fetchedP1.condition
  });

  console.log('P2 (Live):', {
    hasAuction: !!fetchedP2.auction,
    startDate: fetchedP2.auction?.startDate,
    endDate: fetchedP2.auction?.endDate,
    calculatedStatus: calculateStatus(fetchedP2.auction),
    condition: fetchedP2.condition
  });

  console.log('P3 (Ended):', {
    hasAuction: !!fetchedP3.auction,
    startDate: fetchedP3.auction?.startDate,
    endDate: fetchedP3.auction?.endDate,
    calculatedStatus: calculateStatus(fetchedP3.auction),
    condition: fetchedP3.condition
  });

  console.log('P4 (No Auction):', {
    hasAuction: !!fetchedP4.auction,
    calculatedStatus: calculateStatus(fetchedP4.auction),
    condition: fetchedP4.condition
  });

  // Assertions
  if (calculateStatus(fetchedP1.auction) !== 'ON_SCHEDULE') throw new Error('P1 should be ON_SCHEDULE');
  if (calculateStatus(fetchedP2.auction) !== 'LIVE') throw new Error('P2 should be LIVE');
  if (calculateStatus(fetchedP3.auction) !== 'ENDED') throw new Error('P3 should be ENDED');
  if (calculateStatus(fetchedP4.auction) !== 'NO_AUCTION') throw new Error('P4 should be NO_AUCTION');
  if (fetchedP1.condition !== 'GOOD') throw new Error('Product condition must remain GOOD in DB');
  if (fetchedP2.condition !== 'GOOD') throw new Error('Product condition must remain GOOD in DB');

  // Clean up test data
  await Product.deleteMany({ _id: { $in: [p1._id, p2._id, p3._id, p4._id] } });
  await Auction.deleteMany({ _id: { $in: [a1._id, a2._id, a3._id] } });

  console.log('Cleaned up test products & auctions.');
  console.log('--- ALL VERIFICATIONS PASSED SUCCESSFULLY ---');

  await mongoose.connection.close();
}

verifyInventoryAuctionStatus().catch(err => {
  console.error('Error verifying inventory auction status:', err);
  process.exit(1);
});
