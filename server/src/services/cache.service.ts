import { getRedisClient } from '../config/redis';

interface MemoryEntry {
  value: string;
  expiresAt: number;
}

const memoryCache = new Map<string, MemoryEntry>();

export const cacheService = {
  async get<T>(key: string): Promise<T | null> {
    const redis = getRedisClient();
    if (redis) {
      const raw = await redis.get(key);
      return raw ? (JSON.parse(raw) as T) : null;
    }

    const entry = memoryCache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      memoryCache.delete(key);
      return null;
    }
    return JSON.parse(entry.value) as T;
  },

  async set(key: string, value: unknown, ttlSeconds = 60): Promise<void> {
    const serialized = JSON.stringify(value);
    const redis = getRedisClient();
    if (redis) {
      await redis.set(key, serialized, 'EX', ttlSeconds);
      return;
    }

    memoryCache.set(key, {
      value: serialized,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  },

  async del(key: string): Promise<void> {
    const redis = getRedisClient();
    if (redis) {
      await redis.del(key);
      return;
    }
    memoryCache.delete(key);
  },

  async invalidatePrefix(prefix: string): Promise<void> {
    const redis = getRedisClient();
    if (redis) {
      const keys = await redis.keys(`${prefix}*`);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
      return;
    }

    for (const key of memoryCache.keys()) {
      if (key.startsWith(prefix)) {
        memoryCache.delete(key);
      }
    }
  },
};
