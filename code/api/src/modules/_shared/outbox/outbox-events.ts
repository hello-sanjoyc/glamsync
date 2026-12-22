export const OUTBOX_EVENT_TYPES = {
  APPOINTMENT_CREATED: 'appointment.created',
  APPOINTMENT_CONFIRMED: 'appointment.confirmed',
  APPOINTMENT_CANCELLED: 'appointment.cancelled',
  APPOINTMENT_RESCHEDULED: 'appointment.rescheduled',
  APPOINTMENT_COMPLETED: 'appointment.completed',
  PAYMENT_CAPTURED: 'payment.captured',
  PAYMENT_FAILED: 'payment.failed',
  REFUND_PROCESSED: 'refund.processed',
  INVOICE_ISSUED: 'invoice.issued',
} as const;

export type OutboxEventType = (typeof OUTBOX_EVENT_TYPES)[keyof typeof OUTBOX_EVENT_TYPES];

export interface AppointmentEventPayload {
  appointmentId: string;
  clientId: string;
  staffIds: string[];
  startAt: string;
  reason?: string;
}

export interface PaymentEventPayload {
  paymentId: string;
  appointmentId?: string;
  clientId: string;
  amountMinor: number;
  currency: string;
}

export interface RefundEventPayload {
  refundId: string;
  paymentId: string;
  amountMinor: number;
}

export interface InvoiceEventPayload {
  invoiceId: string;
  clientId: string;
  totalMinor: number;
  currency: string;
}
