const express = require('express');
const router = express.Router();
const {
  getMyBuyerTransactions,
  getMySellerTransactions,
  getTransactionById,
  updateTransactionStatus,
} = require('../controllers/transactionController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/my-buyer-transactions', getMyBuyerTransactions);
router.get('/my-seller-transactions', getMySellerTransactions);
router.get('/:id', getTransactionById);
router.patch('/:id/status', updateTransactionStatus);

module.exports = router;
