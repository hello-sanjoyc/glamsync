import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { createTestApp } from '../helpers/app.js';
import { uniqueEmail } from '../helpers/fixtures.js';

async function registerWithBusiness(app: FastifyInstance, namePrefix: string) {
  const email = uniqueEmail(namePrefix);
  const response = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/register',
    payload: {
      fullName: `${namePrefix} Owner`,
      email,
      password: 'SuperSecret123',
      business: { name: `${namePrefix} Business` },
    },
  });
  const body = response.json();
  return {
    accessToken: body.data.tokens.accessToken as string,
    refreshToken: body.data.tokens.refreshToken as string,
  };
}

async function getBusinessId(app: FastifyInstance, accessToken: string): Promise<string> {
  const response = await app.inject({
    method: 'GET',
    url: '/api/v1/me/businesses',
    headers: { authorization: `Bearer ${accessToken}` },
  });
  return response.json().data[0].businessId;
}

describe('security: tenant isolation and auth hardening', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('denies cross-business record access even with a valid access token', async () => {
    const userA = await registerWithBusiness(app, 'tenant-a');
    const userB = await registerWithBusiness(app, 'tenant-b');
    const businessAId = await getBusinessId(app, userA.accessToken);

    const crossAccess = await app.inject({
      method: 'GET',
      url: '/api/v1/onboarding/status',
      headers: { authorization: `Bearer ${userB.accessToken}`, 'x-business-id': businessAId },
    });

    expect(crossAccess.statusCode).toBe(403);
    expect(crossAccess.json().error.code).toBe('BUSINESS_ACCESS_DENIED');
  });

  it('rejects a malformed JWT', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { authorization: 'Bearer this.is.not.a.valid.jwt' },
    });
    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe('TOKEN_INVALID');
  });

  it('rejects requests with no Authorization header on protected routes', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/v1/auth/me' });
    expect(response.statusCode).toBe(401);
  });

  it('rejects access to business-scoped routes after the session is revoked', async () => {
    const user = await registerWithBusiness(app, 'revoked-session');
    const businessId = await getBusinessId(app, user.accessToken);

    const revoke = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/logout',
      headers: { authorization: `Bearer ${user.accessToken}` },
      payload: { refreshToken: user.refreshToken },
    });
    expect(revoke.statusCode).toBe(204);

    const afterRevoke = await app.inject({
      method: 'GET',
      url: '/api/v1/onboarding/status',
      headers: { authorization: `Bearer ${user.accessToken}`, 'x-business-id': businessId },
    });
    expect(afterRevoke.statusCode).toBe(401);
    expect(afterRevoke.json().error.code).toBe('SESSION_REVOKED');
  });

  it('rejects business-scoped requests missing the x-business-id header', async () => {
    const user = await registerWithBusiness(app, 'missing-header');
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/onboarding/status',
      headers: { authorization: `Bearer ${user.accessToken}` },
    });
    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe('BUSINESS_CONTEXT_REQUIRED');
  });

  it('rejects business-scoped requests with a syntactically invalid business id', async () => {
    const user = await registerWithBusiness(app, 'invalid-header');
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/onboarding/status',
      headers: { authorization: `Bearer ${user.accessToken}`, 'x-business-id': 'not-a-uuid' },
    });
    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe('BUSINESS_CONTEXT_REQUIRED');
  });

  it('rejects a well-formed but non-existent business id', async () => {
    const user = await registerWithBusiness(app, 'nonexistent-biz');
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/onboarding/status',
      headers: {
        authorization: `Bearer ${user.accessToken}`,
        'x-business-id': '00000000-0000-0000-0000-000000000000',
      },
    });
    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe('BUSINESS_ACCESS_DENIED');
  });
});
