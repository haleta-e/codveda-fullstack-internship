const notificationQueries = require('../queries/notificationQueries');
const notificationService = require('../services/notificationService');
const { parsePositiveInt } = require('../utils/validators');

const listMyNotifications = async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit || '25', 10), 1), 100);
    const offset = Math.max(parseInt(req.query.offset || '0', 10), 0);

    const data = await notificationQueries.findUserNotifications(req.user.id, { limit, offset });
    return res.status(200).json({
      success: true,
      ...data,
    });
  } catch (err) {
    return next(err);
  }
};

const markNotificationRead = async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid notification ID.' });
    }
    const updated = await notificationQueries.markAsRead(id, req.user.id);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    return res.status(200).json({ success: true, notification: updated });
  } catch (err) {
    return next(err);
  }
};

const markAllNotificationsRead = async (req, res, next) => {
  try {
    const updatedCount = await notificationQueries.markAllAsRead(req.user.id);
    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read.',
      updatedCount,
    });
  } catch (err) {
    return next(err);
  }
};

const removeNotification = async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid notification ID.' });
    }
    const deleted = await notificationQueries.deleteNotification(id, req.user.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    return res.status(200).json({ success: true, message: 'Notification deleted.' });
  } catch (err) {
    return next(err);
  }
};

const triggerDeadlineCheck = async (req, res, next) => {
  try {
    const sent = await notificationService.runDeadlineReminders();
    return res.status(200).json({
      success: true,
      message: `Processed deadline reminders (${sent.length} sent).`,
      count: sent.length,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  listMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  removeNotification,
  triggerDeadlineCheck,
};
