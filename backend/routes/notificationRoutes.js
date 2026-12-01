const express = require('express');
const router = express.Router();
const {
  getNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
} = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');

// All notification routes require authentication
router.use(protect);

router.route('/')
  .get(getNotifications);

router.route('/unread-count')
  .get(getUnreadCount);

router.route('/read-all')
  .patch(markAllNotificationsRead);

router.route('/:id/read')
  .patch(markNotificationRead);

router.route('/:id')
  .delete(deleteNotification);

module.exports = router;
