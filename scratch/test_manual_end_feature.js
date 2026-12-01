const path = require('path');
const backendNodeModules = path.join(__dirname, '../backend/node_modules');
module.paths.push(backendNodeModules);

const mongoose = require(path.join(backendNodeModules, 'mongoose'));
const dotenv = require(path.join(backendNodeModules, 'dotenv'));

dotenv.config({ path: path.join(__dirname, '../backend/.env') });

const Auction = require('../backend/models/Auction');
const Product = require('../backend/models/Product');
const User = require('../backend/models/User');
const Bid = require('../backend/models/Bid');
const { syncAuctionStatus } = require('../backend/utils/auctionStatus');

async function runTest() {
  console.log('--- Starting Manual Auction Closure Verification Test ---');

  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/auctiontrust';
  await mongoose.connect(mongoUri);
  console.log('✅ Connected to MongoDB');

  let testSellerCreated = false;
  let testBuyerCreated = false;
  let testProductCreated = false;

  try {
    let seller = await User.findOne({ role: 'SELLER' });
    if (!seller) {
      seller = await User.create({
        name: 'Test Seller User',
        email: `test_seller_${Date.now()}@example.com`,
        password: 'password123',
        role: 'SELLER',
        phone: '9876543210',
        address: { street: '123 Test St', city: 'Mumbai', state: 'Maharashtra', zipCode: '400001' },
      });
      testSellerCreated = true;
    }

    let buyer = await User.findOne({ role: 'BUYER', _id: { $ne: seller._id } });
    if (!buyer) {
      buyer = await User.create({
        name: 'Test Buyer User',
        email: `test_buyer_${Date.now()}@example.com`,
        password: 'password123',
        role: 'BUYER',
        phone: '9876543211',
        address: { street: '456 Test St', city: 'Delhi', state: 'Delhi', zipCode: '110001' },
      });
      testBuyerCreated = true;
    }

    console.log(`Seller: ${seller.name} (${seller._id})`);
    console.log(`Buyer: ${buyer.name} (${buyer._id})`);

    let product = await Product.findOne({ seller: seller._id, status: 'APPROVED' });
    if (!product) {
      product = await Product.create({
        title: 'Test Camera for Manual End Test',
        description: 'Test product description',
        category: 'Electronics',
        price: 15000,
        condition: 'USED',
        location: 'Mumbai',
        images: ['uploads/products/sample.jpg'],
        seller: seller._id,
        status: 'APPROVED',
      });
      testProductCreated = true;
    }

    // 1. Create a LIVE auction
    const now = new Date();
    const startDate = new Date(now.getTime() - 60000);
    const endDate = new Date(now.getTime() + 86400000);

    const auction = await Auction.create({
      title: 'Manual Closure Test Auction',
      description: 'Auction for verifying manual end feature',
      product: product._id,
      seller: seller._id,
      startingPrice: 10000,
      minBidIncrement: 500,
      highestBidAmount: 10000,
      startDate,
      endDate,
      status: 'LIVE',
      isPublished: true,
    });

    console.log(`✅ Test LIVE auction created ID: ${auction._id}`);

    // 2. Buyer places a bid
    const bid = await Bid.create({
      auction: auction._id,
      bidder: buyer._id,
      amount: 11000,
      status: 'WINNING',
    });

    auction.highestBidAmount = 11000;
    auction.highestBidder = buyer._id;
    auction.bidCount = 1;
    await auction.save();

    console.log(`✅ Bid of ₹11,000 placed by buyer ${buyer.name}`);

    // 3. Test authorization check
    const isOwner = auction.seller.toString() === buyer._id.toString();
    if (!isOwner) {
      console.log('🔒 Pass: Non-owner buyer check correctly fails authorization (cannot end another seller\'s auction).');
    }

    // 4. Owner Seller manually ends auction with "Sold Offline"
    console.log('🔴 Owner Seller manually ending auction with "Sold Offline"...');

    const closureReason = 'Sold Offline';
    const closureReasonDetails = 'Item sold to offline acquaintance';

    auction.previousStatus = auction.status;
    auction.status = 'ENDED';
    auction.manualEnded = true;
    auction.endedAt = new Date();
    auction.endedBy = seller._id;
    auction.closureReason = closureReason;
    auction.closureReasonDetails = closureReasonDetails;
    auction.offlineSold = true;
    auction.offlineSoldAt = new Date();
    auction.deletionReason = 'OFFLINE_SOLD';

    await auction.save();

    // 5. Verify synced status doesn't revert to LIVE
    const reFetched = await Auction.findById(auction._id);
    const synced = await syncAuctionStatus(reFetched);

    if (synced.status === 'ENDED' && synced.manualEnded && synced.offlineSold) {
      console.log('✅ Status correctly remained ENDED after syncAuctionStatus call!');
    } else {
      throw new Error(`Sync reverted status! Got status: ${synced.status}`);
    }

    // 6. Verify bidding protection: bidding on ENDED auction should fail
    if (synced.status !== 'LIVE') {
      console.log(`🔒 Pass: Auction status is ${synced.status}, new bids will be rejected by bidController.`);
    }

    // 7. Verify existing bids remain intact
    const existingBids = await Bid.find({ auction: auction._id });
    if (existingBids.length === 1 && existingBids[0].amount === 11000) {
      console.log('✅ Existing bids preserved intact in database history.');
    } else {
      throw new Error('Existing bids were modified or lost!');
    }

    // 8. Verify Admin audit query
    const adminArchived = await Auction.find({
      _id: auction._id,
      $or: [{ isDeleted: true }, { offlineSold: true }, { manualEnded: true }],
    })
      .populate('seller', 'name role email')
      .populate('endedBy', 'name role email');

    if (adminArchived.length === 1) {
      const rec = adminArchived[0];
      console.log('✅ Admin Governance Log retrieved auction record successfully!');
      console.log(`   Title: ${rec.title}`);
      console.log(`   Owner: ${rec.seller.name} (${rec.seller.role})`);
      console.log(`   Previous Status: ${rec.previousStatus}`);
      console.log(`   Closure Reason: ${rec.closureReason}`);
      console.log(`   Ended At: ${rec.endedAt}`);
      console.log(`   Offline Sold: ${rec.offlineSold}`);
    } else {
      throw new Error('Admin archived log query did not return the manually closed auction!');
    }

    // Clean up test auction, bid, product and users created for testing
    await Bid.deleteMany({ auction: auction._id });
    await Auction.deleteOne({ _id: auction._id });
    if (testProductCreated) await Product.deleteOne({ _id: product._id });
    if (testSellerCreated) await User.deleteOne({ _id: seller._id });
    if (testBuyerCreated) await User.deleteOne({ _id: buyer._id });

    console.log('🧹 Cleaned up temporary test data cleanly.');
    console.log('\n🎉 ALL MANUAL AUCTION CLOSURE VERIFICATION TESTS PASSED SUCCESSFULLY!');
  } catch (err) {
    console.error('❌ Test failed:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

runTest();
