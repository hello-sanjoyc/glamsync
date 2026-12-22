import { z } from 'zod';
import { paginationQuerySchema } from '../../common/pagination/pagination.js';
import { PAYMENT_METHODS } from '../../config/constants.js';

export const createManualPaymentSchema = z.object({
  appointmentId: z.string().uuid().optional(),
  clientId: z.string().uuid(),
  amountMinor: z.number().int().positive(),
  currency: z.string().length(3).optional(),
  method: z.enum(PAYMENT_METHODS),
  referenceNumber: z.string().max(100).optional(),
});

export const createPaymentOrderSchema = z.object({
  appointmentId: z.string().uuid(),
  provider: z.enum(['razorpay', 'stripe']).default('razorpay'),
});

export const createRefundSchema = z.object({
  paymentId: z.string().uuid(),
  amountMinor: z.number().int().positive().optional(),
  reason: z.string().max(255).optional(),
});

export const listPaymentsQuerySchema = paginationQuerySchema.extend({
  appointmentId: z.string().uuid().optional(),
  clientId: z.string().uuid().optional(),
});

export type CreateManualPaymentBody = z.infer<typeof createManualPaymentSchema>;
export type CreatePaymentOrderBody = z.infer<typeof createPaymentOrderSchema>;
export type CreateRefundBody = z.infer<typeof createRefundSchema>;
export type ListPaymentsQuery = z.infer<typeof listPaymentsQuerySchema>;
