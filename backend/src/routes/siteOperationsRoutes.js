import { Router } from 'express';
import { protect, requireProjectManager } from '../middleware/authMiddleware.js';
import {
  getSiteOperationsBootstrap,
  createDailyReport,
  updateDailyReport,
  upsertWorkProgress,
  createSiteIssue,
  updateSiteIssue,
  createSafetyIncident,
  updateSafetyIncident,
  createSiteActivity,
  addSiteEvidence,
  createTomorrowPlan,
} from '../controllers/siteOperationsController.js';

const router = Router();

router.use(protect, requireProjectManager);

router.get('/bootstrap', getSiteOperationsBootstrap);
router.post('/daily-reports', createDailyReport);
router.put('/daily-reports/:id', updateDailyReport);
router.post('/work-progress', upsertWorkProgress);
router.post('/issues', createSiteIssue);
router.put('/issues/:id', updateSiteIssue);
router.post('/safety', createSafetyIncident);
router.put('/safety/:id', updateSafetyIncident);
router.post('/activities', createSiteActivity);
router.post('/evidence', addSiteEvidence);
router.post('/tomorrow-plans', createTomorrowPlan);

export default router;
