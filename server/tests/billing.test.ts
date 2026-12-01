import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();

describe('Billing & Plan Limits', () => {
  it('enforces Free plan project limit and unlocks Pro after checkout', async () => {
    const authRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Founder', email: 'founder@acme.dev', password: 'Password123!' })
      .expect(201);

    const token = authRes.body.data.accessToken;
    const workspaceId = authRes.body.data.defaultWorkspaceId;

    // Create 3 projects (Free plan limit)
    for (const key of ['ONE', 'TWO', 'THR']) {
      await request(app)
        .post(`/api/v1/workspaces/${workspaceId}/projects`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: `Project ${key}`, key })
        .expect(201);
    }

    // 4th project blocked by Free plan limit
    const blocked = await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/projects`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Project Four', key: 'FOUR' })
      .expect(403);
    expect(blocked.body.error.code).toBe('PLAN_LIMIT_REACHED');

    // Upgrade via checkout (demo fallback when Stripe keys unset)
    await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/billing/checkout`)
      .set('Authorization', `Bearer ${token}`)
      .send({ plan: 'pro' })
      .expect(200);

    // 4th project now succeeds
    await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/projects`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Project Four', key: 'FOUR' })
      .expect(201);
  });
});
