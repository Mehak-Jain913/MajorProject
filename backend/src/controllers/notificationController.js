import { Notification } from '../models/Notification.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getNotifications = asyncHandler(async (_req, res) => {
  const notifications = await Notification.find().sort({ createdAt: -1 });
  res.json({ success: true, data: notifications });
});

export const markAllRead = asyncHandler(async (_req, res) => {
  await Notification.updateMany({}, { $set: { read: true } });
  const notifications = await Notification.find().sort({ createdAt: -1 });
  res.json({ success: true, data: notifications });
});

export const archiveNotification = asyncHandler(async (req, res) => {
  const { id } = req.params;
  await Notification.findOneAndDelete({ id });
  res.json({ success: true });
});
