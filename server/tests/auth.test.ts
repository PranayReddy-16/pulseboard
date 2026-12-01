import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();

describe('Auth & Refresh Token Rotation', () => {
  it('registers a user, sets httpOnly refresh cookie, verifies email, and rotates refresh tokens', async () => {
    const regRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'Password123!',
      })
      .expect(201);

    expect(regRes.body.success).toBe(true);
    expect(regRes.body.data.accessToken).toBeDefined();
    expect(regRes.body.data.user.email).toBe('jane@example.com');
    expect(regRes.body.data.user.isEmailVerified).toBe(false);

    const cookies = regRes.headers['set-cookie'];
    expect(cookies).toBeDefined();
    const refreshCookie = Array.isArray(cookies) ? cookies[0] : cookies;
    expect(refreshCookie).toContain('HttpOnly');

    // Verify email using returned dev token
    const verifyRes = await request(app)
      .post('/api/v1/auth/verify-email')
      .send({ token: regRes.body.data.verificationToken })
      .expect(200);
    expect(verifyRes.body.data.user.isEmailVerified).toBe(true);

    // Rotate refresh token
    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', refreshCookie)
      .expect(200);

    expect(refreshRes.body.data.accessToken).toBeDefined();
    const newCookie = refreshRes.headers['set-cookie'][0];

    // Reusing the OLD refresh token must trigger reuse detection (401)
    await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', refreshCookie)
      .expect(401);

    // And the whole family is now revoked, so even the newer cookie is invalidated!
    await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', newCookie)
      .expect(401);
  });

  it('supports forgot-password and reset-password flow', async () => {
    await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Sam Lee', email: 'sam@example.com', password: 'OldPassword1!' })
      .expect(201);

    const forgotRes = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'sam@example.com' })
      .expect(200);

    await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token: forgotRes.body.data.resetToken, password: 'NewPassword1!' })
      .expect(200);

    await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'sam@example.com', password: 'OldPassword1!' })
      .expect(401);

    await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'sam@example.com', password: 'NewPassword1!' })
      .expect(200);
  });
});
