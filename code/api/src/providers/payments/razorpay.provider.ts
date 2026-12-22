import Razorpay from 'razorpay';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '../../config/env.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';
import type {
  PaymentProvider,
  CreateOrderInput,
  CreateOrderResult,
  VerifyWebhookInput,
  WebhookEventResult,
} from './payment.provider.js';

interface RazorpayWebhookPayload {
  event: string;
  payload: {
    payment?: { entity: RazorpayPaymentEntity };
    refund?: { entity: RazorpayRefundEntity };
    order?: { entity: { id: string } };
  };
}

interface RazorpayPaymentEntity {
  id: string;
  order_id: string | null;
  amount: number;
  currency: string;
  status: string;
}

interface RazorpayRefundEntity {
  id: string;
  payment_id: string;
  amount: number;
  currency: string;
  status: string;
}

export class RazorpayProvider implements PaymentProvider {
  readonly name = 'razorpay';
  private readonly client: Razorpay | null;

  constructor() {
    this.client =
      env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET
        ? new Razorpay({ key_id: env.RAZORPAY_KEY_ID, key_secret: env.RAZORPAY_KEY_SECRET })
        : null;
  }

  get isConfigured(): boolean {
    return this.client !== null;
  }

  async createOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
    if (!this.client) {
      throw AppError.serviceUnavailable(
        ERROR_CODES.SERVICE_UNAVAILABLE,
        'Razorpay is not configured for this business',
      );
    }

    const order = await this.client.orders.create({
      amount: input.amountMinor,
      currency: input.currency,
      receipt: input.receiptId,
      notes: input.notes,
    });

    return {
      providerOrderId: order.id,
      amountMinor: Number(order.amount),
      currency: order.currency,
    };
  }

  verifyAndParseWebhook(input: VerifyWebhookInput): WebhookEventResult {
    if (!env.RAZORPAY_WEBHOOK_SECRET) {
      throw AppError.serviceUnavailable(
        ERROR_CODES.SERVICE_UNAVAILABLE,
        'Razorpay webhook secret is not configured',
      );
    }

    if (!input.signatureHeader) {
      throw AppError.unauthorized(ERROR_CODES.WEBHOOK_SIGNATURE_INVALID, 'Missing webhook signature');
    }

    const expectedSignature = createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
      .update(input.rawBody)
      .digest('hex');

    if (!this.timingSafeEqualHex(expectedSignature, input.signatureHeader)) {
      throw AppError.unauthorized(ERROR_CODES.WEBHOOK_SIGNATURE_INVALID, 'Invalid webhook signature');
    }

    const payload = JSON.parse(input.rawBody.toString('utf8')) as RazorpayWebhookPayload;
    return this.parseAlreadyVerifiedPayload(payload);
  }

  /**
   * Parses a Razorpay webhook payload that was already signature-verified
   * at receipt time (see verifyAndParseWebhook) and is now being read back
   * from storage for asynchronous processing — e.g. by the webhook worker.
   * Never call this with unverified, client-supplied bytes.
   */
  parseAlreadyVerifiedPayload(payload: RazorpayWebhookPayload): WebhookEventResult {
    const payment = payload.payload.payment?.entity;
    const refund = payload.payload.refund?.entity;

    if (refund) {
      return {
        providerEventId: `${payload.event}:${refund.id}`,
        eventType: payload.event,
        providerPaymentId: refund.payment_id,
        providerRefundId: refund.id,
        status: refund.status,
        amountMinor: refund.amount,
        currency: refund.currency,
      };
    }

    if (payment) {
      return {
        providerEventId: `${payload.event}:${payment.id}`,
        eventType: payload.event,
        providerPaymentId: payment.id,
        providerOrderId: payment.order_id ?? undefined,
        status: payment.status,
        amountMinor: payment.amount,
        currency: payment.currency,
      };
    }

    throw AppError.badRequest(ERROR_CODES.VALIDATION_ERROR, `Unsupported Razorpay webhook event: ${payload.event}`);
  }

  private timingSafeEqualHex(expectedHex: string, actualHex: string): boolean {
    const expected = Buffer.from(expectedHex, 'hex');
    const actual = Buffer.from(actualHex, 'hex');
    if (expected.length !== actual.length) return false;
    return timingSafeEqual(expected, actual);
  }
}
