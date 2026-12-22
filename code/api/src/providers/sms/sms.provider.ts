export interface SendSmsInput {
  to: string;
  body: string;
}

export interface SendSmsResult {
  providerMessageId: string;
}

export interface SmsProvider {
  readonly isConfigured: boolean;
  send(input: SendSmsInput): Promise<SendSmsResult>;
}

/**
 * No concrete SMS provider is configured in this deployment (no SMS_*
 * credentials). This no-op implementation keeps the SMS queue/worker
 * functional (jobs fail cleanly as "not configured" rather than crashing)
 * until a real provider (Twilio, MSG91, etc.) is wired in Phase 8 behind
 * this same interface.
 */
export class UnconfiguredSmsProvider implements SmsProvider {
  readonly isConfigured = false;

  async send(_input: SendSmsInput): Promise<SendSmsResult> {
    throw new Error('No SMS provider is configured for this environment');
  }
}
