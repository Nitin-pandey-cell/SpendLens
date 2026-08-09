import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import * as ctrl from '../controllers/recurringController';

const router = Router();
router.use(authMiddleware);

router.get('/', ctrl.getRecurring);
router.post('/detect', ctrl.detectRecurring);
router.patch('/:id/confirm', ctrl.confirmRule);
router.delete('/:id', ctrl.dismissRule);

export default router;
