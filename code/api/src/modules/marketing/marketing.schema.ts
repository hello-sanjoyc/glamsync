import { z } from 'zod';

export const createCampaignSchema = z.object({
  name: z.string().min(1).max(150),
  channel: z.enum(['email', 'whatsapp', 'sms']),
  subject: z.string().max(255).optional(),
  body: z.string().optional(),
  scheduledAt: z.string().datetime().optional(),
});

export const updateCampaignSchema = createCampaignSchema.partial().extend({
  status: z.enum(['draft', 'scheduled', 'sending', 'completed', 'cancelled']).optional(),
});

export type CreateCampaignBody = z.infer<typeof createCampaignSchema>;
export type UpdateCampaignBody = z.infer<typeof updateCampaignSchema>;
