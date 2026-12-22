import { z } from 'zod';

export const replyToReviewSchema = z.object({
  businessReply: z.string().min(1).max(2000),
});

export type ReplyToReviewBody = z.infer<typeof replyToReviewSchema>;
