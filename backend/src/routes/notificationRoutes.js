import { Router } from 'express';
import { protect, requireProjectManager } from '../middleware/authMiddleware.js';
import {
  getNotifications,
  markNotificationRead,
  markAllRead,
  archiveNotification,
} from '../controllers/notificationController.js';

const router = Router();

router.use(protect, requireProjectManager);

router.get('/', getNotifications);
router.patch('/mark-all-read', markAllRead);
router.patch('/:id/read', markNotificationRead);
router.delete('/:id', archiveNotification);

export default router;
