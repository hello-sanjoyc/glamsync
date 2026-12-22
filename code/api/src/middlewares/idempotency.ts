import type { FastifyRequest, FastifyReply } from 'fastify';
import { createHash } from 'node:crypto';
import { eq, and, isNull } from 'drizzle-orm';
import { db } from '../db/client.js';
import { idempotencyKeys } from '../db/schema/idempotency-keys.js';
import { AppError } from '../common/errors/app-error.js';
import { ERROR_CODES } from '../common/errors/error-codes.js';

const IDEMPOTENCY_HEADER = 'idempotency-key';
const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000;

function hashRequestBody(body: unknown): string {
  return createHash('sha256').update(JSON.stringify(body ?? {})).digest('hex');
}

/**
 * Looks up a prior response for the given Idempotency-Key + route + request
 * hash. If found, short-circuits by sending the stored response. Otherwise
 * lets the request proceed; the route handler is responsible for calling
 * storeIdempotentResponse() once it has a response to persist.
 */
export async function checkIdempotencyKey(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const header = request.headers[IDEMPOTENCY_HEADER];
  const key = Array.isArray(header) ? header[0] : header;
  if (!key) return;

  const requestHash = hashRequestBody(request.body);
  const businessId = request.businessId;

  const [existing] = await db
    .select()
    .from(idempotencyKeys)
    .where(
      and(
        eq(idempotencyKeys.key, key),
        eq(idempotencyKeys.requestPath, request.url),
        businessId ? eq(idempotencyKeys.businessId, businessId) : isNull(idempotencyKeys.businessId),
      ),
    )
    .limit(1);

  if (!existing) return;

  if (existing.requestHash !== requestHash) {
    throw AppError.conflict(
      ERROR_CODES.IDEMPOTENCY_KEY_CONFLICT,
      'This idempotency key was already used with a different request body',
    );
  }

  if (existing.expiresAt.getTime() < Date.now()) return;

  reply.status(existing.responseStatusCode ?? 200).send(existing.responseBody ?? {});
}

export async function storeIdempotentResponse(
  request: FastifyRequest,
  statusCode: number,
  responseBody: unknown,
): Promise<void> {
  const header = request.headers[IDEMPOTENCY_HEADER];
  const key = Array.isArray(header) ? header[0] : header;
  if (!key) return;

  const requestHash = hashRequestBody(request.body);
  await db
    .insert(idempotencyKeys)
    .values({
      businessId: request.businessId,
      key,
      requestPath: request.url,
      requestHash,
      responseStatusCode: statusCode,
      responseBody: responseBody as Record<string, unknown>,
      expiresAt: new Date(Date.now() + DEFAULT_TTL_MS),
    })
    .onConflictDoNothing();
}
