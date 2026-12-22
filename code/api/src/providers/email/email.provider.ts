export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
  unsubscribeUrl?: string;
}

export interface SendEmailResult {
  accepted: boolean;
  providerMessageId?: string;
}

export class EmailDeliveryError extends Error {
  constructor(
    message: string,
    public readonly retryable: boolean,
  ) {
    super(message);
    this.name = 'EmailDeliveryError';
  }
}

export interface EmailProvider {
  readonly isConfigured: boolean;
  send(input: SendEmailInput): Promise<SendEmailResult>;
}
