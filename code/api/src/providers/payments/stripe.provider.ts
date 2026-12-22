import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';
import type { PaymentProvider, CreateOrderInput, CreateOrderResult, VerifyWebhookInput, WebhookEventResult } from './payment.provider.js';

/**
 * Stripe is optional per the spec and has no credentials configured in this
 * deployment. This stub demonstrates that booking/payment logic depends
 * only on the PaymentProvider interface — a real Stripe integration (using
 * the `stripe` SDK and its own webhook signature scheme) can be dropped in
 * here without touching any other module. It is never registered as the
 * active provider while STRIPE_* env vars are absent.
 */
export class StripeProvider implements PaymentProvider {
  readonly name = 'stripe';
  readonly isConfigured = false;

  async createOrder(_input: CreateOrderInput): Promise<CreateOrderResult> {
    throw AppError.serviceUnavailable(ERROR_CODES.SERVICE_UNAVAILABLE, 'Stripe is not configured');
  }

  verifyAndParseWebhook(_input: VerifyWebhookInput): WebhookEventResult {
    throw AppError.serviceUnavailable(ERROR_CODES.SERVICE_UNAVAILABLE, 'Stripe is not configured');
  }
}
