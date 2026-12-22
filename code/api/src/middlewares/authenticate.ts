import type { FastifyRequest, FastifyReply } from 'fastify';
import { db } from '../db/client.js';
import { SessionsRepository } from '../modules/auth/sessions.repository.js';
import { redis } from '../config/redis.js';
import { REDIS_KEYS } from '../config/constants.js';
import { AppError } from '../common/errors/app-error.js';
import { ERROR_CODES } from '../common/errors/error-codes.js';
import { setUserContext } from '../common/logging/request-context.js';

declare module 'fastify' {
  interface FastifyRequest {
    authUserId?: string;
    authSessionId?: string;
  }
}

const sessionsRepo = new SessionsRepository(db);

/**
 * Verifies the access token JWT, then checks the session has not been
 * revoked. A role/claim embedded in the JWT is never treated as permanently
 * authoritative — membership and session state are re-checked from the
 * database (with Redis-backed revocation acceleration) on every request.
 */
export async function authenticate(request: FastifyRequest, _reply: FastifyReply): Promise<void> {
  try {
    await request.jwtVerify();
  } catch {
    throw AppError.unauthorized(ERROR_CODES.TOKEN_INVALID, 'Invalid or expired access token');
  }

  const payload = request.user;
  const sessionId = payload.sessionId;

  const revokedCacheHit = await redis.get(REDIS_KEYS.sessionRevoked(sessionId));
  if (revokedCacheHit) {
    throw AppError.unauthorized(ERROR_CODES.SESSION_REVOKED, 'Session has been revoked');
  }

  const session = await sessionsRepo.findActiveById(sessionId);
  if (!session) {
    await redis.set(REDIS_KEYS.sessionRevoked(sessionId), '1', 'EX', 3600);
    throw AppError.unauthorized(ERROR_CODES.SESSION_REVOKED, 'Session has been revoked');
  }

  if (session.expiresAt.getTime() < Date.now()) {
    throw AppError.unauthorized(ERROR_CODES.TOKEN_EXPIRED, 'Session has expired');
  }

  request.authUserId = payload.sub;
  request.authSessionId = sessionId;
  setUserContext(payload.sub);
}
