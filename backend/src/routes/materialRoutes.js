import { Router } from 'express';
import { protect, requireProjectManager } from '../middleware/authMiddleware.js';
import {
  getMaterialsBootstrap,
  createMaterial,
  updateMaterial,
  deleteMaterial,
  recordStockIn,
  issueMaterial,
  createMaterialRequest,
  updateMaterialRequestStatus,
  recordConsumption,
  recordWastage,
} from '../controllers/materialController.js';

const router = Router();

router.use(protect, requireProjectManager);

router.get('/bootstrap', getMaterialsBootstrap);
router.post('/', createMaterial);
router.put('/:id', updateMaterial);
router.delete('/:id', deleteMaterial);
router.post('/stock-in', recordStockIn);
router.post('/issue', issueMaterial);
router.post('/requests', createMaterialRequest);
router.patch('/requests/:id/status', updateMaterialRequestStatus);
router.post('/consumption', recordConsumption);
router.post('/wastage', recordWastage);

export default router;
