import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import * as ctrl from '../controllers/budgetController';

const router = Router();
router.use(authMiddleware);

router.get('/', ctrl.getBudgets);
router.post('/', ctrl.createBudget);
router.get('/status', ctrl.getBudgetStatus);
router.delete('/:id', ctrl.deleteBudget);

export default router;
