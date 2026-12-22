import { PaymentsService } from '../../payments/payments.service.js';
import { RazorpayProvider } from '../../../providers/payments/razorpay.provider.js';
import { createModuleLogger } from '../../../config/logger.js';
import type { WebhookEvent } from '../../../db/schema/webhook-events.js';

const log = createModuleLogger('razorpay-webhook');
const paymentsService = new PaymentsService();
const razorpayProvider = new RazorpayProvider();

/**
 * Re-derives the normalized webhook event from the already-persisted raw
 * payload (the signature was verified once, at receipt time, before the
 * row was written — see webhooks.routes.ts) and reconciles payment state.
 */
export async function processRazorpayWebhookEvent(event: WebhookEvent): Promise<void> {
  const payload = event.payload as unknown as Parameters<RazorpayProvider['parseAlreadyVerifiedPayload']>[0];

  const parsed = razorpayProvider.parseAlreadyVerifiedPayload(payload);
  log.info({ event: 'webhook.processing', webhookEventId: event.id, providerEventId: parsed.providerEventId }, 'Reconciling Razorpay webhook event');

  await paymentsService.reconcileFromWebhook(parsed);
}
