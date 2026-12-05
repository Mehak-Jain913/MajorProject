import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getProcurementBootstrap,
  createSupplier,
  createPurchaseRequest,
  updatePurchaseRequestStatus,
  createPurchaseOrder,
  approvePurchaseOrder,
  updateDelivery,
  createGRN,
  postGRN,
} from '../controllers/procurementController.js';

const router = Router();

router.use(protect);

router.get('/bootstrap', getProcurementBootstrap);
router.post('/suppliers', createSupplier);
router.post('/purchase-requests', createPurchaseRequest);
router.patch('/purchase-requests/:id/status', updatePurchaseRequestStatus);
router.post('/purchase-orders', createPurchaseOrder);
router.patch('/purchase-orders/:id/approve', approvePurchaseOrder);
router.patch('/deliveries/:id', updateDelivery);
router.post('/grns', createGRN);
router.post('/grns/:id/post', postGRN);

export default router;
