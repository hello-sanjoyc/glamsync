export interface SendWhatsappTemplateInput {
  to: string;
  templateName: string;
  variables: Record<string, unknown>;
}

export interface SendWhatsappResult {
  providerMessageId: string;
}

export interface WhatsappProvider {
  readonly isConfigured: boolean;
  sendTemplate(input: SendWhatsappTemplateInput): Promise<SendWhatsappResult>;
}
