import { Queue } from 'bullmq';
import { logger } from '../config/logger';
import { getRedisClient } from '../config/redis';

export interface EmailJobData {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface DueReminderJobData {
  taskId: string;
  workspaceId: string;
}

let emailQueue: Queue<EmailJobData> | null = null;
let reminderQueue: Queue<DueReminderJobData> | null = null;

export function initQueues(): void {
  const redis = getRedisClient();
  if (!redis) {
    logger.info('BullMQ queues disabled (no Redis); email jobs will execute inline asynchronously');
    return;
  }

  const connection = redis.duplicate();
  emailQueue = new Queue<EmailJobData>('email-jobs', {
    connection,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: 100,
      removeOnFail: 200,
    },
  });

  reminderQueue = new Queue<DueReminderJobData>('reminder-jobs', {
    connection,
    defaultJobOptions: {
      attempts: 2,
      removeOnComplete: 50,
    },
  });

  logger.info('BullMQ queues initialized');
}

export function getEmailQueue(): Queue<EmailJobData> | null {
  return emailQueue;
}

export function getReminderQueue(): Queue<DueReminderJobData> | null {
  return reminderQueue;
}

export async function closeQueues(): Promise<void> {
  await Promise.all([emailQueue?.close(), reminderQueue?.close()]);
  emailQueue = null;
  reminderQueue = null;
}
