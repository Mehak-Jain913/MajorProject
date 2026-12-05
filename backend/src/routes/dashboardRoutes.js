import { Router } from 'express';
import { protect, requireProjectManager } from '../middleware/authMiddleware.js';
import { getDashboardSummary } from '../controllers/dashboardController.js';

const router = Router();

router.use(protect, requireProjectManager);

router.get('/summary', getDashboardSummary);

export default router;
