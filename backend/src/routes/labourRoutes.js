import { Router } from 'express';
import { protect, requireProjectManager } from '../middleware/authMiddleware.js';
import {
  getLabourBootstrap,
  getLabourCosts,
  createContractor,
  createWorker,
  updateWorker,
  deleteWorker,
  markAttendance,
  createAllocation,
  updateAllocation,
} from '../controllers/labourController.js';

const router = Router();

router.use(protect, requireProjectManager);

router.get('/bootstrap', getLabourBootstrap);
router.get('/costs', getLabourCosts);
router.post('/contractors', createContractor);
router.post('/workers', createWorker);
router.put('/workers/:id', updateWorker);
router.delete('/workers/:id', deleteWorker);
router.post('/attendance', markAttendance);
router.post('/allocations', createAllocation);
router.put('/allocations/:id', updateAllocation);

export default router;
