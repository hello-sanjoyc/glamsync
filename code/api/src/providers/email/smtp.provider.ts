import nodemailer, { type Transporter } from 'nodemailer';
import { env, integrationsEnabled } from '../../config/env.js';
import { createModuleLogger } from '../../config/logger.js';
import { EmailDeliveryError, type EmailProvider, type SendEmailInput, type SendEmailResult } from './email.provider.js';

const log = createModuleLogger('email-provider');

// SMTP reply codes starting with 5xx are permanent failures (bad recipient,
// policy rejection); 4xx and connection-level errors are transient and
// should be retried. See docs/messaging.md.
function isRetryableSmtpError(err: unknown): boolean {
  const code = (err as { responseCode?: number; code?: string }).responseCode;
  if (typeof code === 'number') {
    return code < 500;
  }
  const errCode = (err as { code?: string }).code;
  return errCode === 'ETIMEDOUT' || errCode === 'ECONNECTION' || errCode === 'ESOCKET';
}

export class SmtpProvider implements EmailProvider {
  private transporter: Transporter | null = null;

  get isConfigured(): boolean {
    return integrationsEnabled.email;
  }

  private getTransporter(): Transporter {
    if (!this.transporter) {
      this.transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE,
        auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
        pool: true,
        maxConnections: 3,
        connectionTimeout: 10_000,
        socketTimeout: 15_000,
      });
    }
    return this.transporter;
  }

  async send(input: SendEmailInput): Promise<SendEmailResult> {
    if (!this.isConfigured) {
      throw new EmailDeliveryError('SMTP is not configured for this environment', false);
    }

    try {
      const info = await this.getTransporter().sendMail({
        from: `"${env.SMTP_FROM_NAME}" <${env.SMTP_FROM_EMAIL}>`,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
      });

      // SMTP acceptance only means the message was handed off to the relay,
      // not that it was delivered to the recipient's inbox.
      return { accepted: true, providerMessageId: info.messageId };
    } catch (err) {
      const retryable = isRetryableSmtpError(err);
      log.warn({ err, retryable, to: input.to }, 'SMTP send failed');
      throw new EmailDeliveryError(err instanceof Error ? err.message : 'SMTP send failed', retryable);
    }
  }
}
