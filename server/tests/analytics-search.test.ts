import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();

describe('Analytics Aggregation & Global Search', () => {
  it('computes status counts, overdue tasks, and global text search results', async () => {
    const authRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Analyst', email: 'analyst@acme.dev', password: 'Password123!' })
      .expect(201);

    const token = authRes.body.data.accessToken;
    const workspaceId = authRes.body.data.defaultWorkspaceId;

    const projRes = await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/projects`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Searchable App', key: 'SRCH' })
      .expect(201);
    const projectId = projRes.body.data.project._id;

    // Overdue task
    await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        projectId,
        title: 'Fix Kubernetes ingress timeout',
        status: 'in_progress',
        priority: 'urgent',
        dueDate: new Date(Date.now() - 86400000).toISOString(),
        labels: ['infra'],
      })
      .expect(201);

    // Completed task
    await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        projectId,
        title: 'Deploy OAuth2 login',
        status: 'done',
        priority: 'high',
      })
      .expect(201);

    const analyticsRes = await request(app)
      .get(`/api/v1/workspaces/${workspaceId}/analytics`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const { analytics } = analyticsRes.body.data;
    expect(analytics.summary.totalTasks).toBe(2);
    expect(analytics.summary.completedTasks).toBe(1);
    expect(analytics.summary.overdueCount).toBe(1);
    expect(analytics.summary.completionRate).toBe(50);

    const searchRes = await request(app)
      .get(`/api/v1/workspaces/${workspaceId}/search?q=Kubernetes`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(searchRes.body.data.tasks).toHaveLength(1);
    expect(searchRes.body.data.tasks[0].title).toContain('Kubernetes');
  });
});
