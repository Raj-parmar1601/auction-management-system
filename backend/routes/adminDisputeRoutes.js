const express = require('express');
const router = express.Router();
const {
  getAllDisputes,
  getDisputeById,
  updateDisputeStatus,
  resolveDispute,
} = require('../controllers/adminDisputeController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.use(protect, authorizeRoles('ADMIN'));

router.get('/', getAllDisputes);
router.get('/:id', getDisputeById);
router.patch('/:id/status', updateDisputeStatus);
router.patch('/:id/resolve', resolveDispute);

module.exports = router;
