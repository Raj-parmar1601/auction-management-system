const Product = require('../models/Product');
const Auction = require('../models/Auction');
const { allowedCategories, allowedConditions } = require('../models/Product');
const { notifyAdmins } = require('../services/notificationService');
const { NOTIFICATION_TYPES, REFERENCE_TYPES } = require('../utils/notificationTypes');
const { createAuditLog } = require('../services/auditService');

// Product Management Controller

/**
 * @desc    Upload product images (up to 5)
 * @route   POST /api/products/upload
 * @access  Private (SELLER only)
 */
const uploadImages = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please select at least one image to upload',
      });
    }

    const imageUrls = req.files.map((file) => `/uploads/products/${file.filename}`);

    return res.status(200).json({
      success: true,
      message: 'Images uploaded successfully',
      images: imageUrls,
    });
  } catch (error) {
    console.error('Image upload controller error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during image upload',
      error: error.message,
    });
  }
};

/**
 * @desc    Create a new product draft
 * @route   POST /api/products
 * @access  Private (SELLER only)
 */
const createProduct = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      subCategory,
      images,
      condition,
      brand,
      model,
      year,
      location,
    } = req.body;

    const finalCondition = condition || 'GOOD';
    const finalLocation = location || 'Verified Location';

    // Validate required fields
    if (!title || !description || !category) {
      return res.status(400).json({
        success: false,
        message: 'Title, description, and category are required',
      });
    }

    if (!allowedCategories.includes(category)) {
      return res.status(400).json({
        success: false,
        message: `Invalid category. Permitted categories: ${allowedCategories.join(', ')}`,
      });
    }

    if (!allowedConditions.includes(finalCondition)) {
      return res.status(400).json({
        success: false,
        message: `Invalid condition. Permitted conditions: ${allowedConditions.join(', ')}`,
      });
    }

    if (!images || !Array.isArray(images) || images.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one product image is required',
      });
    }

    if (images.length > 5) {
      return res.status(400).json({
        success: false,
        message: 'A maximum of 5 images is allowed per product',
      });
    }

    const product = await Product.create({
      title: title.trim(),
      description: description.trim(),
      category,
      subCategory: subCategory ? subCategory.trim() : '',
      images,
      condition: finalCondition,
      brand: brand ? brand.trim() : '',
      model: model ? model.trim() : '',
      year: year ? Number(year) : undefined,
      location: finalLocation,
      seller: req.user._id,
      status: 'DRAFT',
      rejectionReason: '',
    });

    await createAuditLog({
      action: 'PRODUCT_CREATED',
      entityType: 'Product',
      entityId: product._id,
      description: `Product draft created: ${product.title}`,
      metadata: { category: product.category, condition: product.condition },
      req,
    });

    return res.status(201).json({
      success: true,
      message: 'Product draft created successfully',
      product,
    });
  } catch (error) {
    console.error('Create product error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error creating product',
    });
  }
};

/**
 * @desc    Get products created by the logged-in seller
 * @route   GET /api/products/my-products
 * @access  Private (SELLER only)
 */
const getMyProducts = async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    const filter = { seller: req.user._id };

    if (req.query.status) {
      const statusParam = req.query.status.toUpperCase();
      if (statusParam === 'PENDING' || statusParam === 'PENDING_REVIEW') {
        filter.status = 'PENDING_APPROVAL';
      } else {
        filter.status = statusParam;
      }
    }

    const products = await Product.find(filter).sort({ createdAt: -1 }).lean();
    const productIds = products.map((p) => p._id);

    const auctions = await Auction.find({ product: { $in: productIds } })
      .select('_id product startDate endDate status title')
      .sort({ createdAt: -1 })
      .lean();

    const auctionMap = {};
    auctions.forEach((a) => {
      const pId = a.product.toString();
      if (!auctionMap[pId]) {
        auctionMap[pId] = a;
      }
    });

    const productsWithAuction = products.map((p) => {
      const a = auctionMap[p._id.toString()];
      return {
        ...p,
        auction: a
          ? {
              _id: a._id,
              auctionId: a._id,
              startDate: a.startDate,
              startTime: a.startDate,
              endDate: a.endDate,
              endTime: a.endDate,
              status: a.status,
            }
          : null,
      };
    });

    return res.status(200).json({
      success: true,
      count: productsWithAuction.length,
      products: productsWithAuction,
    });
  } catch (error) {
    console.error('Get my products error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving seller products',
    });
  }
};

/**
 * @desc    Get single product by ID (Role-aware visibility)
 * @route   GET /api/products/:id
 * @access  Public / Authenticated
 */
const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate(
      'seller',
      'name trustScore averageRating isVerified totalDeals successfulDeals createdAt'
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    // Determine viewing permission based on role & ownership
    const currentUser = req.user; // Set if request passed through optional or required auth
    const isOwner = currentUser && product.seller._id.toString() === currentUser._id.toString();
    const isAdmin = currentUser && currentUser.role === 'ADMIN';

    // If product is not APPROVED, only the owner or an ADMIN can view it
    if (product.status !== 'APPROVED' && !isOwner && !isAdmin) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    const auction = await Auction.findOne({ product: product._id })
      .select('_id product startDate endDate status title')
      .sort({ createdAt: -1 })
      .lean();

    const productData = product.toObject();
    productData.auction = auction
      ? {
          _id: auction._id,
          auctionId: auction._id,
          startDate: auction.startDate,
          startTime: auction.startDate,
          endDate: auction.endDate,
          endTime: auction.endDate,
          status: auction.status,
        }
      : null;

    return res.status(200).json({
      success: true,
      product: productData,
    });
  } catch (error) {
    console.error('Get product by ID error:', error);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving product details',
    });
  }
};

/**
 * @desc    Update seller's own product
 * @route   PUT /api/products/:id
 * @access  Private (SELLER only)
 */
const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    // Ensure seller owns this product
    if (product.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to edit this product',
      });
    }

    const {
      title,
      description,
      category,
      subCategory,
      images,
      condition,
      brand,
      model,
      year,
      location,
    } = req.body;

    if (category && !allowedCategories.includes(category)) {
      return res.status(400).json({
        success: false,
        message: `Invalid category. Permitted categories: ${allowedCategories.join(', ')}`,
      });
    }

    if (condition && !allowedConditions.includes(condition)) {
      return res.status(400).json({
        success: false,
        message: `Invalid condition. Permitted conditions: ${allowedConditions.join(', ')}`,
      });
    }

    if (images !== undefined) {
      if (!Array.isArray(images) || images.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'At least one product image is required',
        });
      }
      if (images.length > 5) {
        return res.status(400).json({
          success: false,
          message: 'Maximum 5 images allowed per product',
        });
      }
      product.images = images;
    }

    if (title !== undefined) product.title = title.trim();
    if (description !== undefined) product.description = description.trim();
    if (category !== undefined) product.category = category;
    if (subCategory !== undefined) product.subCategory = subCategory.trim();
    if (condition !== undefined) product.condition = condition;
    if (brand !== undefined) product.brand = brand.trim();
    if (model !== undefined) product.model = model.trim();
    if (year !== undefined) product.year = year ? Number(year) : undefined;
    if (location !== undefined) product.location = location.trim();

    // Status management:
    // If product was already APPROVED, editing reverts it to PENDING_APPROVAL for admin re-review
    if (product.status === 'APPROVED') {
      product.status = 'PENDING_APPROVAL';
      product.rejectionReason = '';
    }

    const updatedProduct = await product.save();

    return res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      product: updatedProduct,
    });
  } catch (error) {
    console.error('Update product error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error updating product',
    });
  }
};

/**
 * @desc    Delete product (Owner Seller or Admin)
 * @route   DELETE /api/products/:id
 * @access  Private (SELLER or ADMIN)
 */
const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    const isOwner = product.seller.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'ADMIN';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this product',
      });
    }

    await Product.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error) {
    console.error('Delete product error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error deleting product',
    });
  }
};

/**
 * @desc    Submit product draft/rejected product for Admin approval
 * @route   PATCH /api/products/:id/submit
 * @access  Private (SELLER only)
 */
const submitProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    if (product.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to submit this product',
      });
    }

    if (product.status !== 'DRAFT' && product.status !== 'REJECTED') {
      return res.status(400).json({
        success: false,
        message: `Product is already in ${product.status} status and cannot be submitted`,
      });
    }

    // Comprehensive validation before submission
    if (!product.title || product.title.length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Product title must be at least 3 characters',
      });
    }

    if (!product.description || product.description.length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Product description must be at least 10 characters',
      });
    }

    if (!product.images || product.images.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one product image is required before submitting for approval',
      });
    }

    product.status = 'PENDING_APPROVAL';
    product.rejectionReason = '';

    const updatedProduct = await product.save();

    await createAuditLog({
      action: 'PRODUCT_SUBMITTED',
      entityType: 'Product',
      entityId: updatedProduct._id,
      description: `Product submitted for admin approval: ${updatedProduct.title}`,
      metadata: { category: updatedProduct.category },
      req,
    });

    // Notify admins of new pending product
    await notifyAdmins({
      type: NOTIFICATION_TYPES.SYSTEM,
      title: 'Product Pending Approval',
      message: `Product "${product.title}" has been submitted by seller for approval.`,
      referenceType: REFERENCE_TYPES.PRODUCT,
      referenceId: product._id,
    });

    return res.status(200).json({
      success: true,
      message: 'Product submitted for admin approval',
      product: updatedProduct,
    });
  } catch (error) {
    console.error('Submit product error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error submitting product for approval',
    });
  }
};

/**
 * @desc    Get all APPROVED products for Buyers & Public with Search, Filter, and Pagination
 * @route   GET /api/products
 * @access  Public / BUYER
 */
const getApprovedProducts = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 12;
    const skip = (page - 1) * limit;

    const ALLOWED_MARKETPLACE_CATEGORIES = [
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

    // Strict filter: ONLY APPROVED products belonging to allowed Marketplace categories
    const query = { status: 'APPROVED' };

    // Search query across title, description, brand, model
    if (req.query.search && req.query.search.trim()) {
      const searchRegex = new RegExp(req.query.search.trim(), 'i');
      query.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { brand: searchRegex },
        { model: searchRegex },
      ];
    }

    // Category filter
    if (req.query.category && req.query.category.trim() && req.query.category.trim() !== 'All Categories') {
      const catInput = req.query.category.trim();
      if (ALLOWED_MARKETPLACE_CATEGORIES.includes(catInput)) {
        query.category = catInput;
      } else {
        query.category = { $in: [] };
      }
    } else {
      query.category = { $in: ALLOWED_MARKETPLACE_CATEGORIES };
    }

    // Subcategory filter
    if (req.query.subCategory && req.query.subCategory.trim()) {
      query.subCategory = req.query.subCategory.trim();
    }

    // Condition filter
    if (req.query.condition && req.query.condition.trim()) {
      query.condition = req.query.condition.trim();
    }

    const total = await Product.countDocuments(query);
    const products = await Product.find(query)
      .populate('seller', 'name trustScore averageRating isVerified')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const productIds = products.map((p) => p._id);
    const auctions = await Auction.find({ product: { $in: productIds } })
      .select('_id product startDate endDate status title createdAt')
      .sort({ createdAt: -1 })
      .lean();

    const auctionMap = {};
    auctions.forEach((a) => {
      const pId = a.product.toString();
      const existing = auctionMap[pId];
      if (!existing) {
        auctionMap[pId] = a;
      } else {
        const activeStatuses = ['LIVE', 'SCHEDULED', 'DRAFT'];
        if (!activeStatuses.includes(existing.status) && activeStatuses.includes(a.status)) {
          auctionMap[pId] = a;
        }
      }
    });

    const productsWithAuction = products.map((p) => {
      const a = auctionMap[p._id.toString()];
      return {
        ...p,
        auction: a
          ? {
              _id: a._id,
              auctionId: a._id,
              startDate: a.startDate,
              startTime: a.startDate,
              endDate: a.endDate,
              endTime: a.endDate,
              status: a.status,
            }
          : null,
      };
    });

    return res.status(200).json({
      success: true,
      products: productsWithAuction,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    console.error('Get approved products error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving products',
    });
  }
};

module.exports = {
  uploadImages,
  createProduct,
  getMyProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  submitProduct,
  getApprovedProducts,
};
