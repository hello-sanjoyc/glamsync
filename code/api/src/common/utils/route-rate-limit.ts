import { isTest } from '../../config/env.js';

/**
 * Wraps a per-route rate limit config so it is effectively disabled under
 * NODE_ENV=test (integration/security tests issue many requests in a tight
 * loop against a shared app instance), while leaving production/dev limits
 * untouched.
 */
export function routeRateLimit(config: { max: number; timeWindow: string }) {
  return isTest ? { max: 100000, timeWindow: '1 minute' } : config;
}
