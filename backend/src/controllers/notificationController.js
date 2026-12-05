import { Notification } from '../models/Notification.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getNotifications = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const notifications = await Notification.find({ managerId }).sort({ createdAt: -1 });
  const unreadCount = notifications.filter((n) => !n.read).length;
  res.json({ success: true, data: notifications, unreadCount });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;

  const notification = await Notification.findOneAndUpdate(
    { id, managerId },
    { $set: { read: true } },
    { new: true }
  );

  if (!notification) {
    return res.status(404).json({ success: false, error: 'Notification not found.' });
  }

  const unreadCount = await Notification.countDocuments({ managerId, read: false });
  res.json({ success: true, data: notification, unreadCount });
});

export const markAllRead = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  await Notification.updateMany({ managerId, read: false }, { $set: { read: true } });
  const notifications = await Notification.find({ managerId }).sort({ createdAt: -1 });
  res.json({ success: true, data: notifications, unreadCount: 0 });
});

export const archiveNotification = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;
  const deleted = await Notification.findOneAndDelete({ id, managerId });
  if (!deleted) {
    return res.status(404).json({ success: false, error: 'Notification not found.' });
  }
  const unreadCount = await Notification.countDocuments({ managerId, read: false });
  res.json({ success: true, unreadCount });
});
