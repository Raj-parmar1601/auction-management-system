const Product = require('../models/Product');
const { createNotification } = require('../services/notificationService');
const { NOTIFICATION_TYPES, REFERENCE_TYPES } = require('../utils/notificationTypes');
const { createAuditLog } = require('../services/auditService');

/**
 * @desc    Get all products for Admin management
 * @route   GET /api/admin/products
 * @access  Private (ADMIN only)
 */
const getAllProducts = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.status) {
      filter.status = req.query.status.toUpperCase();
    }

    if (req.query.search && req.query.search.trim()) {
      const searchRegex = new RegExp(req.query.search.trim(), 'i');
      filter.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { brand: searchRegex },
        { model: searchRegex },
      ];
    }

    const total = await Product.countDocuments(filter);
    const products = await Product.find(filter)
      .populate(
        'seller',
        'name email phone trustScore averageRating isVerified isBlocked totalDeals successfulDeals'
      )
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    return res.status(200).json({
      success: true,
      products,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    console.error('Admin get all products error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving products for admin',
    });
  }
};

/**
 * @desc    Approve a pending product
 * @route   PATCH /api/admin/products/:id/approve
 * @access  Private (ADMIN only)
 */
const approveProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    if (product.status !== 'PENDING_APPROVAL') {
      return res.status(400).json({
        success: false,
        message: `Product is in ${product.status} status and cannot be approved directly`,
      });
    }

    product.status = 'APPROVED';
    product.rejectionReason = '';

    await product.save();

    const updatedProduct = await Product.findById(product._id).populate(
      'seller',
      'name email phone trustScore averageRating isVerified isBlocked totalDeals successfulDeals'
    );

    // Create Audit Log
    await createAuditLog({
      action: 'ADMIN_APPROVED_PRODUCT',
      entityType: 'Product',
      entityId: product._id,
      description: `Admin approved product: "${product.title}"`,
      metadata: { sellerId: product.seller, category: product.category },
      req,
    });

    // Notify seller of approval
    await createNotification({
      recipient: product.seller,
      type: NOTIFICATION_TYPES.PRODUCT_APPROVED,
      title: 'Product Approved',
      message: `Your product "${product.title}" has been approved and can now be used for an auction.`,
      referenceType: REFERENCE_TYPES.PRODUCT,
      referenceId: product._id,
    });

    return res.status(200).json({
      success: true,
      message: 'Product approved successfully',
      product: updatedProduct,
    });
  } catch (error) {
    console.error('Admin approve product error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error approving product',
    });
  }
};

/**
 * @desc    Reject a pending product with reason
 * @route   PATCH /api/admin/products/:id/reject
 * @access  Private (ADMIN only)
 */
const rejectProduct = async (req, res) => {
  try {
    const { rejectionReason } = req.body;

    if (!rejectionReason || rejectionReason.trim().length < 5) {
      return res.status(400).json({
        success: false,
        message: 'A rejection reason of at least 5 characters is required',
      });
    }

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    if (product.status !== 'PENDING_APPROVAL') {
      return res.status(400).json({
        success: false,
        message: `Product is in ${product.status} status and cannot be rejected`,
      });
    }

    product.status = 'REJECTED';
    product.rejectionReason = rejectionReason.trim();

    const updatedProduct = await product.save();

    // Create Audit Log
    await createAuditLog({
      action: 'ADMIN_REJECTED_PRODUCT',
      entityType: 'Product',
      entityId: product._id,
      description: `Admin rejected product: "${product.title}". Reason: ${product.rejectionReason}`,
      metadata: { sellerId: product.seller, reason: product.rejectionReason },
      req,
    });

    // Notify seller of rejection
    await createNotification({
      recipient: product.seller,
      type: NOTIFICATION_TYPES.PRODUCT_REJECTED,
      title: 'Product Needs Changes',
      message: `Your product "${product.title}" was rejected. Reason: ${rejectionReason.trim()}`,
      referenceType: REFERENCE_TYPES.PRODUCT,
      referenceId: product._id,
    });

    return res.status(200).json({
      success: true,
      message: 'Product rejected with provided reason',
      product: updatedProduct,
    });
  } catch (error) {
    console.error('Admin reject product error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error rejecting product',
    });
  }
};

/**
 * @desc    Delete any product as Admin
 * @route   DELETE /api/admin/products/:id
 * @access  Private (ADMIN only)
 */
const deleteAdminProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    await Product.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Product permanently deleted by Admin',
    });
  } catch (error) {
    console.error('Admin delete product error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error deleting product',
    });
  }
};

module.exports = {
  getAllProducts,
  approveProduct,
  rejectProduct,
  deleteAdminProduct,
};
