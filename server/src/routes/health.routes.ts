import { Router } from 'express';
import mongoose from 'mongoose';
import { getRedisClient } from '../config/redis';

const router = Router();

router.get('/', (_req, res) => {
  const dbState = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  const redisState = getRedisClient() ? 'connected' : 'fallback';
  res.json({
    success: true,
    data: {
      status: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      database: dbState,
      redis: redisState,
    },
  });
});

export default router;
