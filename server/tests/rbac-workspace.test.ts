import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();

describe('Workspaces, Invites & RBAC', () => {
  it('enforces Owner/Admin/Member/Viewer permissions and invite acceptance', async () => {
    const ownerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Owner User', email: 'owner@acme.dev', password: 'Password123!' })
      .expect(201);

    const viewerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Viewer User', email: 'viewer@acme.dev', password: 'Password123!' })
      .expect(201);

    const outsiderRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Outsider', email: 'outsider@acme.dev', password: 'Password123!' })
      .expect(201);

    const ownerToken = ownerRes.body.data.accessToken;
    const viewerToken = viewerRes.body.data.accessToken;
    const outsiderToken = outsiderRes.body.data.accessToken;
    const workspaceId = ownerRes.body.data.defaultWorkspaceId;

    // Outsider cannot read workspace
    await request(app)
      .get(`/api/v1/workspaces/${workspaceId}`)
      .set('Authorization', `Bearer ${outsiderToken}`)
      .expect(403);

    // Owner invites viewer@acme.dev as viewer
    const inviteRes = await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/invites`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ email: 'viewer@acme.dev', role: 'viewer' })
      .expect(201);

    // Viewer accepts invite
    await request(app)
      .post('/api/v1/workspaces/invites/accept')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ token: inviteRes.body.data.invite.inviteToken })
      .expect(200);

    // Viewer can read workspace details
    await request(app)
      .get(`/api/v1/workspaces/${workspaceId}`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .expect(200);

    // Viewer CANNOT create projects (requires member)
    await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/projects`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ name: 'Blocked Project', key: 'BLK' })
      .expect(403);

    // Owner CAN create project
    await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/projects`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Core API', key: 'CORE' })
      .expect(201);
  });
});
