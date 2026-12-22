export interface CreateOrderInput {
  amountMinor: number;
  currency: string;
  receiptId: string;
  notes?: Record<string, string>;
}

export interface CreateOrderResult {
  providerOrderId: string;
  amountMinor: number;
  currency: string;
}

export interface VerifyWebhookInput {
  rawBody: Buffer;
  signatureHeader: string | undefined;
}

export interface WebhookEventResult {
  providerEventId: string;
  eventType: string;
  providerPaymentId?: string;
  providerOrderId?: string;
  providerRefundId?: string;
  status: string;
  amountMinor?: number;
  currency?: string;
}

/**
 * Provider-agnostic payment gateway interface. Booking/payment business
 * logic depends only on this interface so a second provider (Stripe) can be
 * added without touching booking logic — see docs/prompt-api-master.md
 * section 14.
 */
export interface PaymentProvider {
  readonly name: string;
  readonly isConfigured: boolean;

  createOrder(input: CreateOrderInput): Promise<CreateOrderResult>;

  /**
   * Verifies the webhook signature against the exact raw request bytes
   * using a timing-safe comparison, then parses the verified payload into a
   * normalized event. Throws if the signature is invalid.
   */
  verifyAndParseWebhook(input: VerifyWebhookInput): WebhookEventResult;
}
