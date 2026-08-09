import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import * as ctrl from '../controllers/accountController';

const router = Router();
router.use(authMiddleware);

router.get('/', ctrl.getAccounts);
router.post('/', ctrl.createAccount);
router.patch('/:id', ctrl.updateAccount);
router.delete('/:id', ctrl.deleteAccount);

export default router;
