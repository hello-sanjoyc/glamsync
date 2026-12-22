import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { db } from '../../../db/client.js';
import { WebhooksRepository } from './webhooks.repository.js';
import { RazorpayProvider } from '../../../providers/payments/razorpay.provider.js';
import { enqueueWebhookProcessing } from '../../../queues/webhook.queue.js';
import { successResponse } from '../../../common/responses/envelope.js';
import { AppError } from '../../../common/errors/app-error.js';
import { ERROR_CODES } from '../../../common/errors/error-codes.js';
import { createModuleLogger } from '../../../config/logger.js';
import { routeRateLimit } from '../../../common/utils/route-rate-limit.js';

const log = createModuleLogger('webhooks');
const webhooksRepo = new WebhooksRepository(db);
const razorpayProvider = new RazorpayProvider();

declare module 'fastify' {
  interface FastifyRequest {
    rawBody?: Buffer;
  }
}

const RAW_BODY_LIMIT = 1 * 1024 * 1024; // 1MB — generous for a webhook payload, bounded to resist abuse

function getRawBody(request: FastifyRequest): Buffer {
  if (!request.rawBody) {
    throw AppError.badRequest(ERROR_CODES.VALIDATION_ERROR, 'Missing request body');
  }
  return request.rawBody;
}

const webhooksRoutes: FastifyPluginAsync = async (fastify) => {
  // Captures the exact raw bytes for signature verification, since any
  // JSON re-serialization could alter whitespace/key order and break HMAC
  // verification against the provider's original byte stream.
  fastify.addContentTypeParser(
    'application/json',
    { parseAs: 'buffer', bodyLimit: RAW_BODY_LIMIT },
    (request, payload, done) => {
      request.rawBody = payload as Buffer;
      done(null, payload);
    },
  );

  fastify.post(
    '/webhooks/razorpay',
    { config: { rateLimit: routeRateLimit({ max: 120, timeWindow: '1 minute' }) } },
    async (request, reply) => {
      const rawBody = getRawBody(request);
      const signatureHeader = request.headers['x-razorpay-signature'];
      const signature = Array.isArray(signatureHeader) ? signatureHeader[0] : signatureHeader;

      let parsed;
      try {
        parsed = razorpayProvider.verifyAndParseWebhook({ rawBody, signatureHeader: signature });
      } catch (err) {
        log.warn({ event: 'webhook.signature.invalid', err }, 'Razorpay webhook signature verification failed');
        throw err;
      }

      const { event: webhookEvent, isNew } = await webhooksRepo.insertIdempotent({
        provider: 'razorpay',
        providerEventId: parsed.providerEventId,
        eventType: parsed.eventType,
        payload: JSON.parse(rawBody.toString('utf8')),
        signatureValid: 'true',
        status: 'received',
      });

      log.info(
        { event: 'webhook.received', provider: 'razorpay', providerEventId: parsed.providerEventId, isNew },
        'Razorpay webhook received',
      );

      if (isNew) {
        await enqueueWebhookProcessing({ webhookEventId: webhookEvent.id, provider: 'razorpay' });
      }

      // Return quickly after durably persisting the event; actual
      // reconciliation happens asynchronously in the webhook worker.
      reply.status(200).send(successResponse({ received: true }, request.requestId));
    },
  );
};

export default webhooksRoutes;
