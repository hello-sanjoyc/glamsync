import { describe, it, expect } from 'vitest';
import Fastify from 'fastify';
import rateLimit from '@fastify/rate-limit';
import { redis } from '../../config/redis.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';
import errorHandlerPlugin from '../../plugins/error-handler.plugin.js';
import requestContextPlugin from '../../plugins/request-context.plugin.js';

/**
 * Exercises the real @fastify/rate-limit + error-handler wiring end to end
 * (not the app-wide test-mode bypass in routeRateLimit()/rate-limit.plugin.ts,
 * which exists so the rest of the suite isn't rate-limited). This test
 * caught a real bug: @fastify/rate-limit's errorResponseBuilder is thrown
 * directly, so returning a plain envelope object (not an Error with
 * .statusCode) caused the generic handler to respond 500 instead of 429.
 */
describe('rate limiting (real plugin wiring, not the test-mode bypass)', () => {
  it('returns a proper 429 envelope — not a 500 — once the limit is exceeded', async () => {
    const app = Fastify();
    await app.register(requestContextPlugin);
    await app.register(errorHandlerPlugin);
    await app.register(rateLimit, {
      global: true,
      max: 2,
      timeWindow: '1 minute',
      redis,
      nameSpace: `rate-limit:test:${Date.now()}:`,
      errorResponseBuilder: () =>
        AppError.tooManyRequests(ERROR_CODES.RATE_LIMITED, 'Too many requests, please try again later.'),
    });
    app.get('/probe', async () => ({ ok: true }));
    await app.ready();

    const first = await app.inject({ method: 'GET', url: '/probe' });
    const second = await app.inject({ method: 'GET', url: '/probe' });
    const third = await app.inject({ method: 'GET', url: '/probe' });

    expect(first.statusCode).toBe(200);
    expect(second.statusCode).toBe(200);
    expect(third.statusCode).toBe(429);

    const body = third.json();
    expect(body.success).toBe(false);
    expect(body.error.code).toBe('RATE_LIMITED');

    await app.close();
  });
});
