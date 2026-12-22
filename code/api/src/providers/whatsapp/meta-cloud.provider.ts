import { env, integrationsEnabled } from '../../config/env.js';
import { createModuleLogger } from '../../config/logger.js';
import type { WhatsappProvider, SendWhatsappTemplateInput, SendWhatsappResult } from './whatsapp.provider.js';

const log = createModuleLogger('whatsapp-provider');

export class MetaCloudWhatsappProvider implements WhatsappProvider {
  get isConfigured(): boolean {
    return integrationsEnabled.whatsapp;
  }

  async sendTemplate(input: SendWhatsappTemplateInput): Promise<SendWhatsappResult> {
    if (!this.isConfigured) {
      throw new Error('WhatsApp Business Cloud API is not configured for this environment');
    }

    const url = `https://graph.facebook.com/${env.META_GRAPH_API_VERSION}/${env.META_PHONE_NUMBER_ID}/messages`;

    const components = Object.entries(input.variables).length
      ? [
          {
            type: 'body',
            parameters: Object.values(input.variables).map((value) => ({ type: 'text', text: String(value) })),
          },
        ]
      : [];

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.META_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: input.to,
        type: 'template',
        template: {
          name: input.templateName,
          language: { code: 'en' },
          components,
        },
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      log.warn({ status: response.status, body }, 'WhatsApp template send failed');
      const retryable = response.status >= 500 || response.status === 429;
      const err = new Error(`WhatsApp API error (${response.status})`);
      (err as Error & { retryable: boolean }).retryable = retryable;
      throw err;
    }

    const data = (await response.json()) as { messages: Array<{ id: string }> };
    return { providerMessageId: data.messages[0]?.id ?? '' };
  }
}
