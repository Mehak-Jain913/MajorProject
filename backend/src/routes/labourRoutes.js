import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getLabourBootstrap,
  createWorker,
  markAttendance,
  createAllocation,
  updateAllocation,
} from '../controllers/labourController.js';

const router = Router();

router.use(protect);

router.get('/bootstrap', getLabourBootstrap);
router.post('/workers', createWorker);
router.post('/attendance', markAttendance);
router.post('/allocations', createAllocation);
router.put('/allocations/:id', updateAllocation);

export default router;
