export const APP_NAME = 'glamsync-api';

export const ROLES = {
  PLATFORM_ADMIN: 'platform_admin',
  BUSINESS_OWNER: 'business_owner',
  BUSINESS_MANAGER: 'business_manager',
  RECEPTIONIST: 'receptionist',
  STAFF: 'staff',
} as const;

export type RoleCode = (typeof ROLES)[keyof typeof ROLES];

export const APPOINTMENT_STATUSES = [
  'pending',
  'confirmed',
  'checked_in',
  'in_progress',
  'completed',
  'cancelled',
  'no_show',
] as const;

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const PAYMENT_STATUSES = [
  'unpaid',
  'partially_paid',
  'paid',
  'refunded',
  'partially_refunded',
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/** Status of an individual payment row (distinct from the appointment-level aggregate PaymentStatus above). */
export const PAYMENT_RECORD_STATUSES = ['pending', 'captured', 'failed', 'refunded', 'partially_refunded'] as const;
export type PaymentRecordStatus = (typeof PAYMENT_RECORD_STATUSES)[number];

export const PAYMENT_METHODS = ['upi', 'cash', 'card', 'bank_transfer', 'payment_gateway'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const MESSAGE_STATUSES = [
  'queued',
  'processing',
  'sent',
  'delivered',
  'read',
  'failed',
  'cancelled',
] as const;

export type MessageStatus = (typeof MESSAGE_STATUSES)[number];

export const PAGINATION_DEFAULTS = {
  PAGE: 1,
  LIMIT: 20,
  MAX_LIMIT: 500,
};

export const CACHE_TTL_SECONDS = {
  DASHBOARD: 60,
  SERVICE_CATALOG: 300,
  CALENDAR_AVAILABILITY: 15,
};

export const REDIS_KEYS = {
  dashboardCache: (businessId: string, range: string) =>
    `cache:business:${businessId}:dashboard:${range}`,
  servicesCache: (businessId: string) => `cache:business:${businessId}:services`,
  calendarCache: (businessId: string, date: string) =>
    `cache:business:${businessId}:calendar:${date}`,
  sessionRevoked: (sessionId: string) => `auth:revoked:${sessionId}`,
  bookingLock: (businessId: string, staffId: string, startAt: string) =>
    `lock:booking:${businessId}:${staffId}:${startAt}`,
  rateLimit: (scope: string, identifier: string) => `rate-limit:${scope}:${identifier}`,
  // Carries { businessId, actorUserId } for the Google Calendar OAuth
  // round-trip: the callback is an unauthenticated browser GET from Google
  // with no Authorization header, so the tenant context that authorized the
  // original "Connect" click cannot travel any other way. Single-use —
  // deleted by the callback handler on first read.
  googleCalendarOauthState: (nonce: string) => `integrations:google-calendar:oauth-state:${nonce}`,
} as const;
