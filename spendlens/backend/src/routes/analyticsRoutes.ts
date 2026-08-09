import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import * as ctrl from '../controllers/analyticsController';

const router = Router();
router.use(authMiddleware);

router.get('/monthly-summary', ctrl.getMonthlySummary);
router.get('/trend', ctrl.getTrend);
router.get('/top-merchants', ctrl.getTopMerchants);
router.get('/category-breakdown', ctrl.getCategoryBreakdown);
router.get('/day-heatmap', ctrl.getDayHeatmap);

export default router;
