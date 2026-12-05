import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getProjectsBootstrap,
  createProject,
  updateProject,
  createTask,
  updateTask,
} from '../controllers/projectController.js';

const router = Router();

router.use(protect);

router.get('/bootstrap', getProjectsBootstrap);
router.post('/', createProject);
router.put('/:id', updateProject);
router.post('/tasks', createTask);
router.put('/tasks/:id', updateTask);

export default router;
