export type WorkspaceRole = 'owner' | 'admin' | 'member' | 'viewer';
export type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'in_review' | 'done';
export type TaskPriority = 'urgent' | 'high' | 'medium' | 'low';

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  avatarColor: string;
  isEmailVerified?: boolean;
}

export interface Workspace {
  _id: string;
  name: string;
  slug: string;
  ownerId: string;
  plan: 'free' | 'pro';
  subscriptionStatus?: string | null;
}

export interface WorkspaceMembership {
  workspace: Workspace;
  role: WorkspaceRole;
  joinedAt: string;
}

export interface WorkspaceMemberItem {
  _id: string;
  workspaceId: string;
  userId: {
    _id: string;
    name: string;
    email: string;
    avatarColor: string;
    isEmailVerified?: boolean;
  };
  role: WorkspaceRole;
  joinedAt: string;
}

export interface Project {
  _id: string;
  workspaceId: string;
  name: string;
  key: string;
  description: string;
  color: string;
  taskSequence: number;
  archived: boolean;
}

export interface TaskAttachment {
  _id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  uploadedAt: string;
}

export interface Task {
  _id: string;
  workspaceId: string;
  projectId: string;
  key: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  position: number;
  assigneeIds: Array<{
    _id: string;
    name: string;
    email: string;
    avatarColor: string;
  }>;
  labels: string[];
  dueDate?: string | null;
  attachments: TaskAttachment[];
  createdBy: {
    _id: string;
    name: string;
    email: string;
    avatarColor: string;
  };
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface TaskComment {
  _id: string;
  taskId: string;
  authorId: {
    _id: string;
    name: string;
    email: string;
    avatarColor: string;
  };
  body: string;
  createdAt: string;
}

export interface NotificationItem {
  _id: string;
  workspaceId: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  readAt?: string | null;
  createdAt: string;
}

export interface ActivityItem {
  _id: string;
  action: string;
  entityType: string;
  actorId: {
    _id: string;
    name: string;
    email: string;
    avatarColor: string;
  };
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface WorkspaceAnalytics {
  summary: {
    totalTasks: number;
    completedTasks: number;
    overdueCount: number;
    completionRate: number;
  };
  byStatus: Array<{ status: string; count: number }>;
  byPriority: Array<{ priority: string; count: number }>;
  velocity: Array<{ date: string; completed: number }>;
  overdueTasks: Array<{
    _id: string;
    key: string;
    title: string;
    priority: string;
    dueDate: string;
    projectId: string;
  }>;
}
