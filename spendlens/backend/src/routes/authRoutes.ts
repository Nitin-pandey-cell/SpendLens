import { Router } from 'express';
import { z } from 'zod';
import * as auth from '../controllers/authController';
import { validate } from '../middleware/validate';
import { authMiddleware } from '../middleware/auth';
import { authLimiter } from '../middleware/rateLimiter';

const router = Router();

router.post('/register', authLimiter, validate(z.object({
  email: z.string().email(),
  fullName: z.string().min(2).max(100),
  password: z.string().min(8),
  phone: z.string().optional(),
})), auth.register);

router.post('/login', authLimiter, validate(z.object({
  email: z.string().email(),
  password: z.string().min(1),
})), auth.login);

router.post('/refresh', validate(z.object({
  refreshToken: z.string(),
})), auth.refresh);

router.post('/logout', authMiddleware, auth.logout);

export default router;
