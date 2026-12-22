import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { createTestApp } from '../helpers/app.js';
import { uniqueEmail } from '../helpers/fixtures.js';

describe('auth integration', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers a user with a business and returns tokens', async () => {
    const email = uniqueEmail('register');
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        fullName: 'Test Owner',
        email,
        password: 'SuperSecret123',
        business: { name: 'Test Studio' },
      },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json();
    expect(body.success).toBe(true);
    expect(body.data.user.email).toBe(email);
    expect(body.data.tokens.accessToken).toBeTypeOf('string');
    expect(body.data.tokens.refreshToken).toBeTypeOf('string');
  });

  it('rejects registration with a duplicate email', async () => {
    const email = uniqueEmail('dup');
    const payload = { fullName: 'Dup User', email, password: 'SuperSecret123' };

    const first = await app.inject({ method: 'POST', url: '/api/v1/auth/register', payload });
    expect(first.statusCode).toBe(201);

    const second = await app.inject({ method: 'POST', url: '/api/v1/auth/register', payload });
    expect(second.statusCode).toBe(409);
    expect(second.json().error.code).toBe('DUPLICATE_EMAIL');
  });

  it('logs in with correct credentials and rejects incorrect ones', async () => {
    const email = uniqueEmail('login');
    const password = 'SuperSecret123';
    await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: { fullName: 'Login User', email, password },
    });

    const goodLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { email, password },
    });
    expect(goodLogin.statusCode).toBe(200);

    const badLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { email, password: 'wrong-password' },
    });
    expect(badLogin.statusCode).toBe(401);
    expect(badLogin.json().error.code).toBe('INVALID_CREDENTIALS');
  });

  it('rotates refresh tokens and detects reuse of a rotated token', async () => {
    const email = uniqueEmail('refresh');
    const registerResponse = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: { fullName: 'Refresh User', email, password: 'SuperSecret123' },
    });
    const originalRefreshToken = registerResponse.json().data.tokens.refreshToken;

    const firstRefresh = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/refresh',
      payload: { refreshToken: originalRefreshToken },
    });
    expect(firstRefresh.statusCode).toBe(200);
    const rotatedRefreshToken = firstRefresh.json().data.tokens.refreshToken;
    expect(rotatedRefreshToken).not.toBe(originalRefreshToken);

    // Reusing the original (now-rotated) token must fail and revoke the whole family.
    const reuseAttempt = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/refresh',
      payload: { refreshToken: originalRefreshToken },
    });
    expect(reuseAttempt.statusCode).toBe(401);
    expect(reuseAttempt.json().error.code).toBe('SESSION_REUSE_DETECTED');

    // The legitimately rotated token must also now be revoked (family-wide revocation).
    const secondRefreshAttempt = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/refresh',
      payload: { refreshToken: rotatedRefreshToken },
    });
    expect(secondRefreshAttempt.statusCode).toBe(401);
    expect(secondRefreshAttempt.json().error.code).toBe('SESSION_REUSE_DETECTED');
  });

  it('revokes the session on logout so the access token is no longer usable', async () => {
    const email = uniqueEmail('logout');
    const registerResponse = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: { fullName: 'Logout User', email, password: 'SuperSecret123' },
    });
    const { accessToken, refreshToken } = registerResponse.json().data.tokens;

    const meBeforeLogout = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(meBeforeLogout.statusCode).toBe(200);

    const logout = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/logout',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { refreshToken },
    });
    expect(logout.statusCode).toBe(204);

    const meAfterLogout = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(meAfterLogout.statusCode).toBe(401);
    expect(meAfterLogout.json().error.code).toBe('SESSION_REVOKED');
  });

  it('lists businesses for a user and allows switching context via x-business-id', async () => {
    const email = uniqueEmail('tenant-switch');
    const registerResponse = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        fullName: 'Switch User',
        email,
        password: 'SuperSecret123',
        business: { name: 'Switch Studio' },
      },
    });
    const { accessToken } = registerResponse.json().data.tokens;

    const businesses = await app.inject({
      method: 'GET',
      url: '/api/v1/me/businesses',
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(businesses.statusCode).toBe(200);
    const list = businesses.json().data;
    expect(list).toHaveLength(1);
    expect(list[0].role).toBe('business_owner');

    const businessId = list[0].businessId;

    const onboardingStatus = await app.inject({
      method: 'GET',
      url: '/api/v1/onboarding/status',
      headers: { authorization: `Bearer ${accessToken}`, 'x-business-id': businessId },
    });
    expect(onboardingStatus.statusCode).toBe(200);
  });
});
