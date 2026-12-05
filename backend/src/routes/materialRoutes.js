import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getMaterialsBootstrap,
  recordStockIn,
  issueMaterial,
  createMaterialRequest,
  updateMaterialRequestStatus,
  recordConsumption,
  recordWastage,
} from '../controllers/materialController.js';

const router = Router();

router.use(protect);

router.get('/bootstrap', getMaterialsBootstrap);
router.post('/stock-in', recordStockIn);
router.post('/issue', issueMaterial);
router.post('/requests', createMaterialRequest);
router.patch('/requests/:id/status', updateMaterialRequestStatus);
router.post('/consumption', recordConsumption);
router.post('/wastage', recordWastage);

export default router;
