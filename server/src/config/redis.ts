import Redis from 'ioredis';
import { env, isTest } from './env';
import { logger } from './logger';

let redisClient: Redis | null = null;
let redisAvailable = false;

export function getRedisClient(): Redis | null {
  return redisAvailable ? redisClient : null;
}

export async function initRedis(): Promise<Redis | null> {
  if (isTest || !env.REDIS_URL) {
    logger.info('Redis disabled (test mode or REDIS_URL unset); using in-memory fallback');
    return null;
  }

  try {
    const client = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: null,
      enableReadyCheck: true,
      lazyConnect: true,
      retryStrategy(times) {
        if (times > 3) return null;
        return Math.min(times * 200, 1000);
      },
    });

    client.on('error', (err) => {
      redisAvailable = false;
      logger.warn({ err: err.message }, 'Redis connection error');
    });

    client.on('ready', () => {
      redisAvailable = true;
      logger.info('Redis connected and ready');
    });

    await client.connect();
    await client.ping();
    redisClient = client;
    redisAvailable = true;
    return client;
  } catch (err) {
    redisAvailable = false;
    logger.warn(
      { err: err instanceof Error ? err.message : String(err) },
      'Redis unavailable; falling back to in-memory cache and single-node Socket.io'
    );
    return null;
  }
}

export async function closeRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit().catch(() => undefined);
    redisClient = null;
    redisAvailable = false;
  }
}
