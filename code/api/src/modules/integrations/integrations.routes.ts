import type { FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify';
import { randomUUID } from 'node:crypto';
import { env } from '../../config/env.js';
import { redis } from '../../config/redis.js';
import { REDIS_KEYS } from '../../config/constants.js';
import { authenticatedTenant } from '../../middlewares/authenticated-tenant.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';
import { successResponse } from '../../common/responses/envelope.js';
import { createModuleLogger } from '../../config/logger.js';
import { GoogleCalendarService } from './google-calendar.service.js';

const log = createModuleLogger('integrations-routes');
const calendarService = new GoogleCalendarService();

const OAUTH_STATE_TTL_SECONDS = 600; // 10 min — generous for a consent-screen round-trip

/**
 * Settings → Integrations → Google Calendar routes.
 *
 * Connect is a two-step dance because the OAuth callback (GET from Google's
 * servers to ours, driven by the browser's redirect) carries no
 * Authorization header — it cannot go through authenticatedTenant() like
 * every other route here:
 *
 *   1. POST /integrations/google-calendar/connect (authenticated) — stashes
 *      {businessId, actorUserId} in Redis under a random nonce, returns a
 *      Google consent URL embedding that nonce as `state`. The browser is
 *      navigated there by client-side JS (not a plain <a href>, since the
 *      initiating call does need the access-token header).
 *   2. GET /integrations/google-calendar/callback (unauthenticated) —
 *      Google redirects the plain browser here with ?code&state. The nonce
 *      is looked up once (and deleted) to recover which business this was
 *      for, then the credential is stored and the browser is bounced back
 *      into Settings.
 */
const integrationsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post(
    '/integrations/google-calendar/connect',
    { preHandler: authenticatedTenant() },
    async (request: FastifyRequest, reply: FastifyReply) => {
      if (!calendarService.isConfigured) {
        throw AppError.serviceUnavailable(
          ERROR_CODES.SERVICE_UNAVAILABLE,
          'Google Calendar integration is not configured',
        );
      }

      const nonce = randomUUID();
      await redis.set(
        REDIS_KEYS.googleCalendarOauthState(nonce),
        JSON.stringify({ businessId: request.businessId, actorUserId: request.authUserId }),
        'EX',
        OAUTH_STATE_TTL_SECONDS,
      );

      const authUrl = calendarService.buildAuthUrl(buildCallbackUrl(request), nonce);
      reply.status(200).send(successResponse({ authUrl }, request.requestId));
    },
  );

  fastify.get(
    '/integrations/google-calendar/callback',
    async (request: FastifyRequest<{ Querystring: { code?: string; state?: string; error?: string } }>, reply: FastifyReply) => {
      const settingsUrl = new URL('/settings', env.APP_URL);
      settingsUrl.searchParams.set('tab', 'Integrations');
      const fail = (reason: string) => {
        settingsUrl.searchParams.set('googleCalendarError', reason);
        return reply.redirect(settingsUrl.toString());
      };

      const { code, state, error } = request.query;
      if (error) return fail(error);
      if (!code || !state) return fail('missing_params');

      const stateKey = REDIS_KEYS.googleCalendarOauthState(state);
      const raw = await redis.get(stateKey);
      if (!raw) return fail('expired_or_invalid_state');
      await redis.del(stateKey); // single-use, regardless of outcome below

      let businessId: string;
      try {
        ({ businessId } = JSON.parse(raw) as { businessId: string });
      } catch {
        return fail('invalid_state');
      }

      try {
        await calendarService.connect(code, buildCallbackUrl(request), businessId);
      } catch (err) {
        log.error({ err, businessId, event: 'google_calendar.connect.failed' }, 'Google Calendar connect failed');
        return fail('connect_failed');
      }

      settingsUrl.searchParams.set('googleCalendarConnected', '1');
      return reply.redirect(settingsUrl.toString());
    },
  );

  fastify.get(
    '/integrations/google-calendar/status',
    { preHandler: authenticatedTenant() },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const status = await calendarService.getStatus(request.businessId!);
      reply.status(200).send(successResponse(status, request.requestId));
    },
  );

  fastify.delete(
    '/integrations/google-calendar',
    { preHandler: authenticatedTenant() },
    async (request: FastifyRequest, reply: FastifyReply) => {
      await calendarService.disconnect(request.businessId!);
      reply.status(204).send();
    },
  );
};

function buildCallbackUrl(request: FastifyRequest): string {
  if (env.GOOGLE_CALENDAR_REDIRECT_URI) return env.GOOGLE_CALENDAR_REDIRECT_URI;
  const proto = request.protocol;
  const host = request.hostname;
  const port = request.socket.localPort;
  const base = port && port !== 80 && port !== 443 ? `${proto}://${host}:${port}` : `${proto}://${host}`;
  return `${base}${env.API_PREFIX}/integrations/google-calendar/callback`;
}

export default integrationsRoutes;
