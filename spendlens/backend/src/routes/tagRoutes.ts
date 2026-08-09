import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import * as ctrl from '../controllers/tagController';

const router = Router();
router.use(authMiddleware);

router.get('/', ctrl.getTags);
router.post('/', ctrl.createTag);
router.post('/:id/transactions', ctrl.addTagToTransaction);
router.delete('/:id/transactions/:tagId', ctrl.removeTagFromTransaction);

export default router;
