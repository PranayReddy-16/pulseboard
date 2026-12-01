import { Worker } from 'bullmq';
import { logger } from '../config/logger';
import { getRedisClient } from '../config/redis';
import { sendMailNow } from '../services/email.service';
import { EmailJobData } from './queues';

let emailWorker: Worker<EmailJobData> | null = null;

export function startEmailWorker(): void {
  const redis = getRedisClient();
  if (!redis) return;

  emailWorker = new Worker<EmailJobData>(
    'email-jobs',
    async (job) => {
      await sendMailNow(job.data);
    },
    {
      connection: redis.duplicate(),
      concurrency: 5,
    }
  );

  emailWorker.on('completed', (job) => {
    logger.debug({ jobId: job.id, to: job.data.to }, 'Email job completed');
  });

  emailWorker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, err: err.message }, 'Email job failed');
  });

  logger.info('BullMQ email worker started');
}

export async function stopEmailWorker(): Promise<void> {
  if (emailWorker) {
    await emailWorker.close();
    emailWorker = null;
  }
}
