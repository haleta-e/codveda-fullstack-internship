const express = require('express');
const notificationController = require('../controllers/notificationController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/', notificationController.listMyNotifications);
router.patch('/read-all', notificationController.markAllNotificationsRead);
router.patch('/:id/read', notificationController.markNotificationRead);
router.delete('/:id', notificationController.removeNotification);
router.post('/check-deadlines', authorizeRoles('admin'), notificationController.triggerDeadlineCheck);

module.exports = router;
