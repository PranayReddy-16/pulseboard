import { Router } from 'express';
import authRoutes from './auth.routes';
import healthRoutes from './health.routes';
import notificationRoutes from './notification.routes';
import workspaceRoutes from './workspace.routes';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/workspaces', workspaceRoutes);
router.use('/notifications', notificationRoutes);

export default router;
