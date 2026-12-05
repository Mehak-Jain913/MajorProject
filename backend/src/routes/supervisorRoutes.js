import { Router } from 'express';
import { protect, requireProjectManager } from '../middleware/authMiddleware.js';
import {
  getSupervisors,
  createSupervisor,
  updateSupervisor,
  toggleSupervisorStatus,
  deleteSupervisor,
} from '../controllers/supervisorController.js';

const router = Router();

router.use(protect, requireProjectManager);

router.get('/', getSupervisors);
router.post('/', createSupervisor);
router.put('/:id', updateSupervisor);
router.patch('/:id/status', toggleSupervisorStatus);
router.delete('/:id', deleteSupervisor);

export default router;
