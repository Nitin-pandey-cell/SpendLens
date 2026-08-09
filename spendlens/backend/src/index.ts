import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { apiLimiter } from './middleware/rateLimiter';
import authRoutes from './routes/authRoutes';
import accountRoutes from './routes/accountRoutes';
import transactionRoutes from './routes/transactionRoutes';
import analyticsRoutes from './routes/analyticsRoutes';
import budgetRoutes from './routes/budgetRoutes';
import tagRoutes from './routes/tagRoutes';
import recurringRoutes from './routes/recurringRoutes';
import prisma from './db/prisma';

// Import workers so they start processing
import './jobs/worker';

const app = express();
const PORT = parseInt(process.env.PORT || '4000', 10);

// Middleware
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || '*', credentials: true }));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(apiLimiter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/budgets', budgetRoutes);
app.use('/api/tags', tagRoutes);
app.use('/api/recurring', recurringRoutes);

// Categories endpoint (public, no auth needed for listing)
app.get('/api/categories', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      include: { children: true },
      where: { parent_category_id: null },
      orderBy: { name: 'asc' },
    });
    res.json(categories);
  } catch (err) { next(err); }
});

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Start
app.listen(PORT, () => {
  console.log(`🚀 SpendLens backend running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down...');
  await prisma.$disconnect();
  process.exit(0);
});

export default app;
