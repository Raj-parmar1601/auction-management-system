const express = require('express');
const router = express.Router();
const { getAdminAuditLogs, getAdminAuditLogById } = require('../controllers/adminAuditController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

// All audit routes strictly require ADMIN authorization
router.use(protect, authorizeRoles('ADMIN'));

router.get('/', getAdminAuditLogs);
router.get('/:id', getAdminAuditLogById);

module.exports = router;
