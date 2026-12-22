import fp from 'fastify-plugin';
import type { FastifyPluginAsync } from 'fastify';
import rateLimit from '@fastify/rate-limit';
import { redis } from '../config/redis.js';
import { AppError } from '../common/errors/app-error.js';
import { ERROR_CODES } from '../common/errors/error-codes.js';
import { isTest } from '../config/env.js';
import { createModuleLogger } from '../config/logger.js';

const log = createModuleLogger('rate-limit');

const rateLimitPlugin: FastifyPluginAsync = async (fastify) => {
  await fastify.register(rateLimit, {
    global: !isTest,
    max: 300,
    timeWindow: '1 minute',
    redis,
    nameSpace: 'rate-limit:global:',
    // Fail open when Redis is unavailable (e.g. Upstash quota exceeded) so a
    // Redis error never propagates as a 500 to end users.
    skipOnError: true,
    // @fastify/rate-limit `throw`s whatever this returns, so it must be a
    // real Error (with .statusCode) — not a plain envelope object — or the
    // generic error handler cannot recognize it and falls back to a 500.
    errorResponseBuilder: () =>
      AppError.tooManyRequests(ERROR_CODES.RATE_LIMITED, 'Too many requests, please try again later.'),
    onExceeding: (req) => {
      log.warn({ ip: req.ip, url: req.url }, 'Rate limit approaching');
    },
  });
};

export default fp(rateLimitPlugin, { name: 'rate-limit' });
