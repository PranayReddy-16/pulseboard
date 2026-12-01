import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();

describe('Kanban Tasks, Cursor Pagination & Optimistic Concurrency', () => {
  it('creates tasks with sequential keys, moves cards with version check, and paginates via cursor', async () => {
    const authRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Dev Lead', email: 'lead@acme.dev', password: 'Password123!' })
      .expect(201);

    const token = authRes.body.data.accessToken;
    const workspaceId = authRes.body.data.defaultWorkspaceId;

    const projRes = await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/projects`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Backend', key: 'ENG' })
      .expect(201);

    const projectId = projRes.body.data.project._id;

    // Create 3 tasks
    const t1 = await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({ projectId, title: 'Setup Express', status: 'todo', priority: 'high' })
      .expect(201);

    expect(t1.body.data.task.key).toBe('ENG-1');
    expect(t1.body.data.task.version).toBe(1);

    const t2 = await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({ projectId, title: 'Setup Redis', status: 'todo', priority: 'medium' })
      .expect(201);

    expect(t2.body.data.task.key).toBe('ENG-2');

    await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({ projectId, title: 'Setup CI', status: 'backlog', priority: 'low' })
      .expect(201);

    // Cursor pagination (limit 2)
    const page1 = await request(app)
      .get(`/api/v1/workspaces/${workspaceId}/tasks?limit=2`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(page1.body.data.items).toHaveLength(2);
    expect(page1.body.data.hasMore).toBe(true);
    expect(page1.body.data.nextCursor).toBeTruthy();

    const page2 = await request(app)
      .get(`/api/v1/workspaces/${workspaceId}/tasks?limit=2&cursor=${page1.body.data.nextCursor}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(page2.body.data.items).toHaveLength(1);
    expect(page2.body.data.hasMore).toBe(false);

    // Move task with matching expectedVersion (1 -> 2)
    const taskId = t1.body.data.task._id;
    const moveRes = await request(app)
      .patch(`/api/v1/workspaces/${workspaceId}/tasks/${taskId}/move`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'in_progress', position: 1500, expectedVersion: 1 })
      .expect(200);

    expect(moveRes.body.data.task.status).toBe('in_progress');
    expect(moveRes.body.data.task.version).toBe(2);

    // Stale expectedVersion (1) must return 409 VERSION_CONFLICT
    const conflictRes = await request(app)
      .patch(`/api/v1/workspaces/${workspaceId}/tasks/${taskId}/move`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'done', position: 1000, expectedVersion: 1 })
      .expect(409);

    expect(conflictRes.body.error.code).toBe('VERSION_CONFLICT');

    // Add comment
    await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/tasks/${taskId}/comments`)
      .set('Authorization', `Bearer ${token}`)
      .send({ body: 'Looks great!' })
      .expect(201);

    // Activity log records events
    const actRes = await request(app)
      .get(`/api/v1/workspaces/${workspaceId}/activity`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(actRes.body.data.items.length).toBeGreaterThanOrEqual(4);
  });
});
