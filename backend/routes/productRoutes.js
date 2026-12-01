const express = require('express');
const router = express.Router();
const {
  uploadImages,
  createProduct,
  getMyProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  submitProduct,
  getApprovedProducts,
} = require('../controllers/productController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { uploadProductImages } = require('../middleware/uploadMiddleware');

// Public Marketplace Route
router.get('/', getApprovedProducts);

// Protected Product Routes (BUYER and SELLER)
router.post('/upload', protect, authorizeRoles('BUYER', 'SELLER'), uploadProductImages, uploadImages);
router.post('/', protect, authorizeRoles('BUYER', 'SELLER'), createProduct);
router.get('/my-products', protect, authorizeRoles('BUYER', 'SELLER'), getMyProducts);
router.patch('/:id/submit', protect, authorizeRoles('BUYER', 'SELLER'), submitProduct);
router.put('/:id', protect, authorizeRoles('BUYER', 'SELLER'), updateProduct);

// Product Details Route (Role-aware)
router.get('/:id', optionalAuth, getProductById);

// Delete Route (Owner BUYER/SELLER or ADMIN)
router.delete('/:id', protect, authorizeRoles('BUYER', 'SELLER', 'ADMIN'), deleteProduct);

module.exports = router;
