const express = require('express');
const router = express.Router();
const {
  getAdminTransactions,
  getAdminTransactionById,
  adminCreateTransaction,
} = require('../controllers/transactionController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.use(protect, authorizeRoles('ADMIN'));

router.get('/', getAdminTransactions);
router.get('/:id', getAdminTransactionById);
router.post('/from-auction/:auctionId', adminCreateTransaction);

module.exports = router;
