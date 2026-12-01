const express = require('express');
const router = express.Router();
const {
  getAllProducts,
  approveProduct,
  rejectProduct,
  deleteAdminProduct,
} = require('../controllers/adminProductController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

// All routes in this router require ADMIN role
router.use(protect, authorizeRoles('ADMIN'));

router.get('/', getAllProducts);
router.patch('/:id/approve', approveProduct);
router.patch('/:id/reject', rejectProduct);
router.delete('/:id', deleteAdminProduct);

module.exports = router;
