import { Router } from 'express';
import { activityController } from '../controllers/activity.controller';
import { analyticsController } from '../controllers/analytics.controller';
import { billingController } from '../controllers/billing.controller';
import { projectController } from '../controllers/project.controller';
import { searchController } from '../controllers/search.controller';
import { workspaceController } from '../controllers/workspace.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { requireWorkspaceRole } from '../middlewares/rbac.middleware';
import { validate } from '../middlewares/validate.middleware';
import { checkoutSchema } from '../validators/billing.validator';
import { createProjectSchema, updateProjectSchema } from '../validators/project.validator';
import {
  acceptInviteSchema,
  createWorkspaceSchema,
  inviteMemberSchema,
  removeMemberSchema,
  updateMemberRoleSchema,
  workspaceParamSchema,
} from '../validators/workspace.validator';
import taskRoutes from './task.routes';

const router = Router();

router.use(requireAuth);

/**
 * @openapi
 * /workspaces:
 *   get:
 *     tags: [Workspaces]
 *     summary: List all workspaces the authenticated user belongs to
 */
router.get('/', workspaceController.list);
router.post('/', validate(createWorkspaceSchema), workspaceController.create);
router.post('/invites/accept', validate(acceptInviteSchema), workspaceController.acceptInvite);

router.get(
  '/:workspaceId',
  validate(workspaceParamSchema),
  requireWorkspaceRole('viewer'),
  workspaceController.getDetails
);

router.post(
  '/:workspaceId/invites',
  validate(inviteMemberSchema),
  requireWorkspaceRole('admin'),
  workspaceController.inviteMember
);

router.patch(
  '/:workspaceId/members/:memberId',
  validate(updateMemberRoleSchema),
  requireWorkspaceRole('admin'),
  workspaceController.updateMemberRole
);

router.delete(
  '/:workspaceId/members/:memberId',
  validate(removeMemberSchema),
  requireWorkspaceRole('admin'),
  workspaceController.removeMember
);

// Projects
router.get(
  '/:workspaceId/projects',
  validate(workspaceParamSchema),
  requireWorkspaceRole('viewer'),
  projectController.list
);
router.post(
  '/:workspaceId/projects',
  validate(createProjectSchema),
  requireWorkspaceRole('member'),
  projectController.create
);
router.patch(
  '/:workspaceId/projects/:projectId',
  validate(updateProjectSchema),
  requireWorkspaceRole('admin'),
  projectController.update
);
router.delete(
  '/:workspaceId/projects/:projectId',
  requireWorkspaceRole('admin'),
  projectController.remove
);

// Tasks & Comments nested under workspace
router.use('/:workspaceId/tasks', taskRoutes);

// Activity, Analytics, Search
router.get(
  '/:workspaceId/activity',
  validate(workspaceParamSchema),
  requireWorkspaceRole('viewer'),
  activityController.list
);
router.get(
  '/:workspaceId/analytics',
  validate(workspaceParamSchema),
  requireWorkspaceRole('viewer'),
  analyticsController.getWorkspaceAnalytics
);
router.get(
  '/:workspaceId/search',
  validate(workspaceParamSchema),
  requireWorkspaceRole('viewer'),
  searchController.search
);

// Workspace Billing
router.get(
  '/:workspaceId/billing',
  validate(workspaceParamSchema),
  requireWorkspaceRole('viewer'),
  billingController.status
);
router.post(
  '/:workspaceId/billing/checkout',
  validate(checkoutSchema),
  requireWorkspaceRole('owner'),
  billingController.checkout
);
router.post(
  '/:workspaceId/billing/downgrade',
  validate(workspaceParamSchema),
  requireWorkspaceRole('owner'),
  billingController.downgrade
);

export default router;
