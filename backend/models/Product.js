const mongoose = require('mongoose');

const allowedCategories = [
  'Electronics',
  'Vehicles',
  'Furniture',
  'Fashion',
  'Collectibles',
  'Books',
  'Sports',
  'Home & Garden',
  'Other',
];

const allowedConditions = ['NEW', 'LIKE_NEW', 'GOOD', 'FAIR', 'USED'];

const allowedStatuses = ['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED'];

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide a product title'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Please provide a product description'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Please select a category'],
      enum: {
        values: allowedCategories,
        message: '{VALUE} is not a valid category',
      },
    },
    subCategory: {
      type: String,
      default: '',
      trim: true,
    },
    images: {
      type: [String],
      required: [true, 'Please provide at least one product image'],
      validate: {
        validator: function (val) {
          return Array.isArray(val) && val.length <= 5;
        },
        message: 'A product can have at most 5 images',
      },
    },
    condition: {
      type: String,
      required: [true, 'Please specify product condition'],
      enum: {
        values: allowedConditions,
        message: '{VALUE} is not a valid condition',
      },
    },
    brand: {
      type: String,
      default: '',
      trim: true,
    },
    model: {
      type: String,
      default: '',
      trim: true,
    },
    year: {
      type: Number,
      validate: {
        validator: function (val) {
          if (val === undefined || val === null) return true;
          const currentYear = new Date().getFullYear();
          return val >= 1800 && val <= currentYear;
        },
        message: 'Year must be between 1800 and the current year',
      },
    },
    location: {
      type: String,
      required: [true, 'Please provide the item location'],
      trim: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Product must belong to a seller'],
    },
    status: {
      type: String,
      enum: {
        values: allowedStatuses,
        message: '{VALUE} is not a valid product status',
      },
      default: 'DRAFT',
    },
    rejectionReason: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for fast searching and filtering
productSchema.index({ title: 'text', description: 'text', brand: 'text', model: 'text' });
productSchema.index({ status: 1, category: 1, condition: 1 });
productSchema.index({ seller: 1 });

const Product = mongoose.model('Product', productSchema);

module.exports = Product;
module.exports.allowedCategories = allowedCategories;
module.exports.allowedConditions = allowedConditions;
module.exports.allowedStatuses = allowedStatuses;
