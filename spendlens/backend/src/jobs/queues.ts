import { Queue } from 'bullmq';
import redis from '../db/redis';

const connection = { connection: redis };

export const summaryQueue = new Queue('monthly-summary', connection);
export const recurringQueue = new Queue('recurring-detect', connection);
