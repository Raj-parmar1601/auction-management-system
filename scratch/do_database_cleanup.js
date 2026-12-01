const path = require('path');
const mongoose = require(path.join(__dirname, '../backend/node_modules/mongoose'));
const dotenv = require(path.join(__dirname, '../backend/node_modules/dotenv'));

dotenv.config({ path: path.join(__dirname, '../backend/.env') });

const User = require(path.join(__dirname, '../backend/models/User'));
const Product = require(path.join(__dirname, '../backend/models/Product'));
const Auction = require(path.join(__dirname, '../backend/models/Auction'));
const Bid = require(path.join(__dirname, '../backend/models/Bid'));
const Dispute = require(path.join(__dirname, '../backend/models/Dispute'));
const Notification = require(path.join(__dirname, '../backend/models/Notification'));
const AuditLog = require(path.join(__dirname, '../backend/models/AuditLog'));

async function performCleanup() {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auction_trust_platform';
    await mongoose.connect(mongoUri);
    console.log('MongoDB connected for database cleanup.');

    // 1. Identify Admin user to preserve
    const adminUser = await User.findOne({ role: 'ADMIN' });
    if (!adminUser) {
      throw new Error('Admin user not found! Aborting cleanup to prevent losing Admin account.');
    }

    console.log('\n--- PRESERVED ADMIN ACCOUNT ---');
    console.log(`ID: ${adminUser._id}`);
    console.log(`Name: ${adminUser.name}`);
    console.log(`Email: ${adminUser.email}`);
    console.log(`Role: ${adminUser.role}`);
    console.log(`Trust Score: ${adminUser.trustScore}`);
    console.log('-------------------------------\n');

    // 2. Delete non-Admin users
    const userDel = await User.deleteMany({ _id: { $ne: adminUser._id } });
    console.log(`Deleted ${userDel.deletedCount} non-Admin user accounts.`);

    // 3. Delete Products
    const prodDel = await Product.deleteMany({});
    console.log(`Deleted ${prodDel.deletedCount} products.`);

    // 4. Delete Auctions
    const aucDel = await Auction.deleteMany({});
    console.log(`Deleted ${aucDel.deletedCount} auctions.`);

    // 5. Delete Bids
    const bidDel = await Bid.deleteMany({});
    console.log(`Deleted ${bidDel.deletedCount} bids.`);

    // 6. Delete Disputes
    const dispDel = await Dispute.deleteMany({});
    console.log(`Deleted ${dispDel.deletedCount} disputes.`);

    // 7. Delete Notifications
    const notifDel = await Notification.deleteMany({});
    console.log(`Deleted ${notifDel.deletedCount} notifications.`);

    // 8. Delete Audit Logs
    const auditDel = await AuditLog.deleteMany({});
    console.log(`Deleted ${auditDel.deletedCount} audit logs.`);

    // 9. Clean up any dynamic/legacy collections if they exist in db
    const collections = await mongoose.connection.db.listCollections().toArray();
    for (const col of collections) {
      if (['transactions', 'deals', 'orders', 'payments', 'invoices'].includes(col.name)) {
        await mongoose.connection.db.collection(col.name).deleteMany({});
        console.log(`Cleared legacy collection "${col.name}".`);
      }
    }

    // 10. Verify final counts
    const finalTotalUsers = await User.countDocuments();
    const finalAdmins = await User.countDocuments({ role: 'ADMIN' });
    const finalSellers = await User.countDocuments({ role: 'SELLER' });
    const finalBuyers = await User.countDocuments({ role: 'BUYER' });
    const finalProducts = await Product.countDocuments();
    const finalAuctions = await Auction.countDocuments();
    const finalBids = await Bid.countDocuments();
    const finalDisputes = await Dispute.countDocuments();
    const finalNotifications = await Notification.countDocuments();
    const finalAuditLogs = await AuditLog.countDocuments();

    console.log('\n========================================================');
    console.log('FINAL DATABASE CLEANUP SUMMARY');
    console.log('========================================================');
    console.log(`Total Users: ${finalTotalUsers} (Admin: ${finalAdmins}, Seller: ${finalSellers}, Buyer: ${finalBuyers})`);
    console.log(`Products: ${finalProducts}`);
    console.log(`Auctions: ${finalAuctions}`);
    console.log(`Bids: ${finalBids}`);
    console.log(`Disputes: ${finalDisputes}`);
    console.log(`Notifications: ${finalNotifications}`);
    console.log(`Audit Logs: ${finalAuditLogs}`);
    console.log('========================================================\n');

    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('Database cleanup error:', err);
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
    process.exit(1);
  }
}

performCleanup();
