import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getNotifications,
  markAllRead,
  archiveNotification,
} from '../controllers/notificationController.js';

const router = Router();

router.use(protect);

router.get('/', getNotifications);
router.patch('/mark-all-read', markAllRead);
router.delete('/:id', archiveNotification);

export default router;
