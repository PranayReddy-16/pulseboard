import { Router } from 'express';
import { commentController } from '../controllers/comment.controller';
import { taskController } from '../controllers/task.controller';
import { requireWorkspaceRole } from '../middlewares/rbac.middleware';
import { uploadAttachment } from '../middlewares/upload.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  createCommentSchema,
  createTaskSchema,
  listTasksQuerySchema,
  moveTaskSchema,
  updateTaskSchema,
} from '../validators/task.validator';

const router = Router({ mergeParams: true });

/**
 * @openapi
 * /workspaces/{workspaceId}/tasks:
 *   get:
 *     tags: [Tasks]
 *     summary: List or filter tasks with cursor pagination
 */
router.get(
  '/',
  validate(listTasksQuerySchema),
  requireWorkspaceRole('viewer'),
  taskController.list
);

router.post(
  '/',
  validate(createTaskSchema),
  requireWorkspaceRole('member'),
  taskController.create
);

router.get('/:taskId', requireWorkspaceRole('viewer'), taskController.getById);

router.patch(
  '/:taskId',
  validate(updateTaskSchema),
  requireWorkspaceRole('member'),
  taskController.update
);

router.patch(
  '/:taskId/move',
  validate(moveTaskSchema),
  requireWorkspaceRole('member'),
  taskController.move
);

router.post(
  '/:taskId/attachments',
  requireWorkspaceRole('member'),
  uploadAttachment.single('file'),
  taskController.uploadAttachment
);

router.delete('/:taskId', requireWorkspaceRole('member'), taskController.remove);

// Task Comments
router.get('/:taskId/comments', requireWorkspaceRole('viewer'), commentController.list);
router.post(
  '/:taskId/comments',
  validate(createCommentSchema),
  requireWorkspaceRole('member'),
  commentController.create
);
router.delete(
  '/:taskId/comments/:commentId',
  requireWorkspaceRole('member'),
  commentController.remove
);

export default router;
