const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a name'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Please provide an email address'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email address',
      ],
    },
    password: {
      type: String,
      required: [true, 'Please provide a password'],
      minlength: [6, 'Password must be at least 6 characters'],
    },
    phone: {
      type: String,
      required: [
        function () {
          return this.role !== 'ADMIN';
        },
        'Please provide a phone number',
      ],
      trim: true,
    },
    role: {
      type: String,
      enum: ['ADMIN', 'SELLER', 'BUYER'],
      default: 'BUYER',
      required: true,
    },
    profileImage: {
      type: String,
      default: '',
    },
    address: {
      street: { type: String, default: '', trim: true },
      city: {
        type: String,
        required: [
          function () {
            return this.role !== 'ADMIN';
          },
          'City is required',
        ],
        trim: true,
      },
      state: {
        type: String,
        required: [
          function () {
            return this.role !== 'ADMIN';
          },
          'State is required',
        ],
        trim: true,
      },
      pincode: { type: String, default: '', trim: true },
      country: { type: String, default: 'India', trim: true },
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    trustScore: {
      type: Number,
      default: 50,
      min: 0,
      max: 100,
    },
    totalDeals: {
      type: Number,
      default: 0,
    },
    successfulDeals: {
      type: Number,
      default: 0,
    },
    cancelledDeals: {
      type: Number,
      default: 0,
    },
    disputeCount: {
      type: Number,
      default: 0,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: function (doc, ret) {
        delete ret.password;
        return ret;
      },
    },
    toObject: {
      transform: function (doc, ret) {
        delete ret.password;
        return ret;
      },
    },
  }
);

// Pre-save hook: Hash password using bcryptjs if modified
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare entered password with hashed password in database
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);

module.exports = User;
