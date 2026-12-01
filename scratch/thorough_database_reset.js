const path = require('path');
const mongoose = require(path.join(__dirname, '../backend/node_modules/mongoose'));
const dotenv = require(path.join(__dirname, '../backend/node_modules/dotenv'));

dotenv.config({ path: path.join(__dirname, '../backend/.env') });

async function runThoroughDatabaseReset() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auction_trust_platform';
  console.log(`Connecting to MongoDB URI: ${mongoUri}`);

  try {
    await mongoose.connect(mongoUri);
    const db = mongoose.connection.db;

    console.log('\n========================================================');
    console.log(`ACTIVE DATABASE: ${db.databaseName}`);
    console.log('========================================================\n');

    // 1. List all collections and initial counts
    const collections = await db.listCollections().toArray();
    console.log('=== BEFORE CLEANUP COLLECTION COUNTS ===');
    const beforeCounts = {};
    for (const col of collections) {
      const count = await db.collection(col.name).countDocuments();
      beforeCounts[col.name] = count;
      console.log(`  ${col.name}: ${count}`);
    }

    // 2. Identify and confirm preserved Admin account
    const adminUser = await db.collection('users').findOne({ role: 'ADMIN' });
    if (!adminUser) {
      throw new Error('CRITICAL ERROR: Intended Admin user not found! Aborting cleanup.');
    }

    console.log('\n--- PRESERVED ADMIN ACCOUNT DETAILS ---');
    console.log(`Name: ${adminUser.name}`);
    console.log(`Email: ${adminUser.email}`);
    console.log(`Role: ${adminUser.role}`);
    console.log(`_id: ${adminUser._id}`);
    console.log('---------------------------------------\n');

    // 3. Clean collections without dropping them or dropping database
    const collectionsToEmpty = [
      'products',
      'auctions',
      'bids',
      'disputes',
      'disputeresponses',
      'reviews',
      'notifications',
      'transactions',
      'orders',
      'payments',
      'invoices',
      'auditlogs'
    ];

    console.log('=== PERFORMING CONTROLLED DOCUMENT CLEANUP ===');
    for (const colName of collectionsToEmpty) {
      const colExists = collections.some(c => c.name === colName);
      if (colExists) {
        const delRes = await db.collection(colName).deleteMany({});
        console.log(`✓ Emptied collection "${colName}": deleted ${delRes.deletedCount} documents.`);
      } else {
        console.log(`- Collection "${colName}" not present in schema.`);
      }
    }

    // 4. Delete non-ADMIN users
    const userDelRes = await db.collection('users').deleteMany({ _id: { $ne: adminUser._id } });
    console.log(`✓ Cleaned "users" collection: deleted ${userDelRes.deletedCount} non-Admin users (Sellers/Buyers). Preserved 1 Admin.`);

    // 5. Final counts verification
    console.log('\n=== AFTER CLEANUP COLLECTION COUNTS ===');
    const afterCounts = {};
    const updatedCollections = await db.listCollections().toArray();
    for (const col of updatedCollections) {
      const count = await db.collection(col.name).countDocuments();
      afterCounts[col.name] = count;
      console.log(`  ${col.name}: ${count}`);
    }

    const finalAdmins = await db.collection('users').countDocuments({ role: 'ADMIN' });
    const finalSellers = await db.collection('users').countDocuments({ role: 'SELLER' });
    const finalBuyers = await db.collection('users').countDocuments({ role: 'BUYER' });
    const finalUsersTotal = await db.collection('users').countDocuments({});

    console.log('\n========================================================');
    console.log('FINAL USER STATUS AUDIT');
    console.log('========================================================');
    console.log(`ADMIN = ${finalAdmins}`);
    console.log(`SELLER = ${finalSellers}`);
    console.log(`BUYER = ${finalBuyers}`);
    console.log(`TOTAL USERS = ${finalUsersTotal}`);
    console.log('========================================================\n');

    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('Fatal cleanup error:', err);
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
    process.exit(1);
  }
}

runThoroughDatabaseReset();
