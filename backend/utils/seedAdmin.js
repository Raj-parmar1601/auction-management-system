const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables from backend/.env
dotenv.config({ path: path.join(__dirname, '../.env') });

const User = require('../models/User');

const seedAdmin = async () => {
  let openedConnectionLocally = false;
  try {
    if (mongoose.connection.readyState === 0) {
      const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auction_trust_platform';
      await mongoose.connect(mongoUri);
      openedConnectionLocally = true;
      console.log('MongoDB connected for Admin Seed script.');
    }

    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@auction.com').toLowerCase().trim();
    const adminName = (process.env.ADMIN_NAME || 'System Admin').trim();
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@12345';
    const adminPhone = (process.env.ADMIN_PHONE || '9999999999').trim();

    // Check if an admin already exists by email or role
    let admin = await User.findOne({
      $or: [{ role: 'ADMIN' }, { email: adminEmail }],
    });

    if (admin) {
      console.log(`Admin account found: ${admin.email} (Role: ${admin.role}). Verifying credentials & permissions...`);
      let modified = false;

      if (admin.role !== 'ADMIN') {
        admin.role = 'ADMIN';
        modified = true;
      }
      if (!admin.isVerified) {
        admin.isVerified = true;
        modified = true;
      }
      if (admin.isBlocked) {
        admin.isBlocked = false;
        modified = true;
      }
      if (!admin.phone) {
        admin.phone = adminPhone;
        modified = true;
      }
      if (!admin.address || !admin.address.city || !admin.address.state) {
        admin.address = {
          street: 'Admin HQ',
          city: 'New Delhi',
          state: 'Delhi',
          pincode: '110001',
          country: 'India',
        };
        modified = true;
      }

      // Check if password matches configured ADMIN_PASSWORD
      const passwordMatches = await admin.matchPassword(adminPassword);
      if (!passwordMatches) {
        console.log('Admin password updated to match configuration.');
        admin.password = adminPassword; // Pre-save hook will hash this
        modified = true;
      }

      if (modified) {
        await admin.save();
        console.log('Admin account synchronization complete.');
      } else {
        console.log('Admin account is up to date.');
      }

      if (require.main === module && openedConnectionLocally) {
        await mongoose.connection.close();
        process.exit(0);
      }
      return admin;
    }

    // Create the initial admin account
    const newAdmin = await User.create({
      name: adminName,
      email: adminEmail,
      password: adminPassword, // Will be hashed by pre('save') hook in User model
      role: 'ADMIN',
      phone: adminPhone,
      address: {
        street: 'Admin HQ',
        city: 'New Delhi',
        state: 'Delhi',
        pincode: '110001',
        country: 'India',
      },
      isVerified: true,
      isBlocked: false,
      trustScore: 100,
    });

    console.log('Admin account successfully created:');
    console.log(`- ID: ${newAdmin._id}`);
    console.log(`- Name: ${newAdmin.name}`);
    console.log(`- Email: ${newAdmin.email}`);
    console.log(`- Role: ${newAdmin.role}`);
    console.log(`- Trust Score: ${newAdmin.trustScore}`);
    console.log(`- Verified: ${newAdmin.isVerified}`);

    if (require.main === module && openedConnectionLocally) {
      await mongoose.connection.close();
      console.log('Database connection closed.');
      process.exit(0);
    }
    return newAdmin;
  } catch (error) {
    console.error('Error during admin seeding:', error.message);
    if (require.main === module) {
      if (openedConnectionLocally && mongoose.connection.readyState !== 0) {
        await mongoose.connection.close();
      }
      process.exit(1);
    }
    throw error;
  }
};

if (require.main === module) {
  seedAdmin();
}

module.exports = seedAdmin;
