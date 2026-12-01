const express = require('express');
const router = express.Router();
const {
  createDispute,
  getMyDisputes,
  getDisputeById,
  respondToDispute,
  cancelDispute,
} = require('../controllers/disputeController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.post('/', createDispute);
router.get('/my-disputes', getMyDisputes);
router.get('/:id', getDisputeById);
router.post('/:id/respond', respondToDispute);
router.patch('/:id/cancel', cancelDispute);

module.exports = router;
