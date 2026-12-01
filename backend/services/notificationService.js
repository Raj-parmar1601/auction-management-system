const Notification = require('../models/Notification');
const User = require('../models/User');

/**
 * Generate a unique notification ID (e.g., NOT-2026-000123)
 */
const generateNotificationId = async () => {
  const year = new Date().getFullYear();
  const count = await Notification.countDocuments();
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  const sequence = String(count + 1).padStart(6, '0');
  return `NOT-${year}-${sequence.slice(-4)}${randomSuffix.toString().slice(-2)}`;
};

/**
 * Centralized service to create a single notification
 * @param {Object} params
 * @param {string|ObjectId} params.recipient - User ObjectId
 * @param {string} params.type - One of NOTIFICATION_TYPES
 * @param {string} params.title - Notification title
 * @param {string} params.message - Notification message
 * @param {string} [params.referenceType] - One of REFERENCE_TYPES
 * @param {string|ObjectId} [params.referenceId] - Associated entity ObjectId
 * @param {boolean} [params.preventDuplicate] - If true, avoids duplicate unread notification for same ref
 */
const createNotification = async ({
  recipient,
  type,
  title,
  message,
  referenceType = 'SYSTEM',
  referenceId = null,
  preventDuplicate = false,
}) => {
  try {
    if (!recipient || !type || !title || !message) {
      console.warn('createNotification: Missing mandatory fields', { recipient, type, title });
      return null;
    }

    if (preventDuplicate && referenceId) {
      const existing = await Notification.findOne({
        recipient,
        type,
        referenceId,
        isRead: false,
      });
      if (existing) {
        return existing;
      }
    }

    let notificationId;
    let isUnique = false;
    let attempts = 0;

    while (!isUnique && attempts < 5) {
      attempts++;
      notificationId = await generateNotificationId();
      const existingId = await Notification.findOne({ notificationId });
      if (!existingId) {
        isUnique = true;
      }
    }

    const notification = await Notification.create({
      notificationId,
      recipient,
      type,
      title,
      message,
      referenceType,
      referenceId,
      isRead: false,
    });

    return notification;
  } catch (error) {
    console.error('Error creating notification:', error.message);
    return null;
  }
};

/**
 * Broadcast notification to all active system administrators
 */
const notifyAdmins = async ({
  type,
  title,
  message,
  referenceType = 'SYSTEM',
  referenceId = null,
}) => {
  try {
    const admins = await User.find({ role: 'ADMIN', isBlocked: false }).select('_id');
    const promises = admins.map((admin) =>
      createNotification({
        recipient: admin._id,
        type,
        title,
        message,
        referenceType,
        referenceId,
      })
    );
    return await Promise.all(promises);
  } catch (error) {
    console.error('Error notifying admins:', error.message);
    return [];
  }
};

module.exports = {
  createNotification,
  notifyAdmins,
  generateNotificationId,
};
