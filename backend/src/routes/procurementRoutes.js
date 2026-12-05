import { Router } from 'express';
import { protect, requireProjectManager } from '../middleware/authMiddleware.js';
import {
  getProcurementBootstrap,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  createPurchaseRequest,
  updatePurchaseRequestStatus,
  createPurchaseOrder,
  approvePurchaseOrder,
  updateDelivery,
  createGRN,
  postGRN,
} from '../controllers/procurementController.js';

const router = Router();

router.use(protect, requireProjectManager);

router.get('/bootstrap', getProcurementBootstrap);
router.post('/suppliers', createSupplier);
router.put('/suppliers/:id', updateSupplier);
router.delete('/suppliers/:id', deleteSupplier);
router.post('/purchase-requests', createPurchaseRequest);
router.patch('/purchase-requests/:id/status', updatePurchaseRequestStatus);
router.post('/purchase-orders', createPurchaseOrder);
router.patch('/purchase-orders/:id/approve', approvePurchaseOrder);
router.patch('/deliveries/:id', updateDelivery);
router.post('/grns', createGRN);
router.post('/grns/:id/post', postGRN);

export default router;
