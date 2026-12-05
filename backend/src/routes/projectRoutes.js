import { Router } from 'express';
import { protect, requireProjectManager } from '../middleware/authMiddleware.js';
import {
  getProjectsBootstrap,
  createProject,
  updateProject,
  deleteProject,
  assignSupervisorsToProject,
  createTask,
  updateTask,
} from '../controllers/projectController.js';

const router = Router();

router.use(protect, requireProjectManager);

router.get('/bootstrap', getProjectsBootstrap);
router.post('/', createProject);
router.put('/:id', updateProject);
router.patch('/:id/supervisors', assignSupervisorsToProject);
router.delete('/:id', deleteProject);
router.post('/tasks', createTask);
router.put('/tasks/:id', updateTask);

export default router;
