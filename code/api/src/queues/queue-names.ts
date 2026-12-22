export const QUEUE_NAMES = {
  EMAIL: 'email',
  WHATSAPP: 'whatsapp',
  SMS: 'sms',
  APPOINTMENT_REMINDERS: 'appointment-reminders',
  MARKETING_CAMPAIGNS: 'marketing-campaigns',
  WEBHOOK_PROCESSING: 'webhook-processing',
  NOTIFICATION_PROCESSING: 'notification-processing',
  OUTBOX_DISPATCH: 'outbox-dispatch',
  SUBSCRIPTION_MAINTENANCE: 'subscription-maintenance',
  DATA_MAINTENANCE: 'data-maintenance',
} as const;

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];
