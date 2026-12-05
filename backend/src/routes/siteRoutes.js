import { Router } from 'express';
import { protect, requireProjectManager } from '../middleware/authMiddleware.js';
import { getSites, createSite, updateSite, deleteSite } from '../controllers/siteController.js';

const router = Router();

router.use(protect, requireProjectManager);

router.get('/', getSites);
router.post('/', createSite);
router.put('/:id', updateSite);
router.delete('/:id', deleteSite);

export default router;
