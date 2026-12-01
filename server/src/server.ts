import http from 'http';
import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/db';
import { env } from './config/env';
import { logger } from './config/logger';
import { closeRedis, initRedis } from './config/redis';
import { startEmailWorker, stopEmailWorker } from './jobs/email.worker';
import { closeQueues, initQueues } from './jobs/queues';
import { initSocketServer } from './sockets';

async function bootstrap() {
  await connectDatabase();
  await initRedis();
  initQueues();
  startEmailWorker();

  const app = createApp();
  const httpServer = http.createServer(app);
  await initSocketServer(httpServer);

  httpServer.listen(env.PORT, () => {
    logger.info(`PulseBoard API running on http://localhost:${env.PORT}`);
    logger.info(`Swagger docs available at http://localhost:${env.PORT}/api/docs`);
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Graceful shutdown initiated');
    httpServer.close(async () => {
      await stopEmailWorker();
      await closeQueues();
      await closeRedis();
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  logger.error({ err }, 'Fatal error during server startup');
  process.exit(1);
});
