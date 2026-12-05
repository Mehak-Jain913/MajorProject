import { Notification } from '../models/Notification.js';
import { generateUniqueId } from './idGenerator.js';

/**
 * Creates a persistent notification for the owning Project Manager.
 * If eventKey is supplied and an unread notification with that eventKey already exists
 * for this manager, avoids creating a duplicate.
 */
export const createManagerNotification = async ({
  managerId,
  title,
  message,
  type = 'info',
  category = 'system',
  link = '',
  eventKey = '',
}) => {
  if (!managerId || !title || !message) return null;

  if (eventKey) {
    const existingUnread = await Notification.findOne({
      managerId,
      eventKey,
      read: false,
    });
    if (existingUnread) {
      return existingUnread;
    }
  }

  const nowLabel = new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return Notification.create({
    id: generateUniqueId('NTF'),
    managerId,
    title,
    message,
    time: `Today, ${nowLabel}`,
    read: false,
    type,
    category,
    link,
    eventKey,
  });
};
