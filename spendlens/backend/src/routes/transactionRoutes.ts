import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import * as ctrl from '../controllers/transactionController';

const router = Router();
router.use(authMiddleware);

router.get('/', ctrl.getTransactions);
router.post('/', ctrl.createTransaction);
router.patch('/:id', ctrl.updateTransaction);
router.delete('/:id', ctrl.deleteTransaction);
router.post('/bulk-import', ctrl.bulkImport);

export default router;
