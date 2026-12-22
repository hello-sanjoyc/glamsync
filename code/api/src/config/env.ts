import 'dotenv/config';
import { z } from 'zod';

const rawEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4003),
  HOST: z.string().default('127.0.0.1'),
  API_PREFIX: z.string().default('/api/v1'),

  DB_HOST: z.string().min(1, 'DB_HOST is required'),
  DB_PORT: z.coerce.number().int().positive().default(5432),
  DB_NAME: z.string().min(1, 'DB_NAME is required'),
  DB_USER: z.string().min(1, 'DB_USER is required'),
  DB_PASSWORD: z.string().min(1, 'DB_PASSWORD is required'),
  DB_SSLMODE: z.enum(['disable', 'require', 'prefer', 'verify-ca', 'verify-full']).default('require'),
  DB_POOL_MAX: z.coerce.number().int().positive().default(20),

  REDIS_HOST: z.string().min(1, 'REDIS_HOST is required'),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_USERNAME: z.string().optional().default(''),
  REDIS_PASSWORD: z.string().optional().default(''),
  REDIS_TLS: z.string().default('false').transform((v) => v === 'true' || v === '1'),
  REDIS_PREFIX: z.string().default('glamsync'),

  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  JWT_ACCESS_TTL: z.string().default('12h'),
  JWT_REFRESH_TTL: z.string().default('30d'),

  APP_URL: z.string().url(),
  PUBLIC_BOOKING_URL: z.string().url(),
  ALLOWED_ORIGINS: z.string().default(''),

  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: z.string().default('false').transform((v) => v === 'true' || v === '1'),
  SMTP_USERNAME: z.string().optional().default(''),
  SMTP_PASSWORD: z.string().optional().default(''),
  SMTP_FROM_EMAIL: z.string().optional().default('no-reply@glamsync.app'),
  SMTP_FROM_NAME: z.string().optional().default('GlamSync'),

  META_GRAPH_API_VERSION: z.string().optional().default('v21.0'),
  META_ACCESS_TOKEN: z.string().optional().default(''),
  META_APP_SECRET: z.string().optional().default(''),
  META_WEBHOOK_VERIFY_TOKEN: z.string().optional().default(''),
  META_PHONE_NUMBER_ID: z.string().optional().default(''),
  META_WABA_ID: z.string().optional().default(''),

  RAZORPAY_KEY_ID: z.string().optional().default(''),
  RAZORPAY_SECRET: z.string().optional().default(''),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional().default(''),
  MERCHANT_ID: z.string().optional().default(''),

  S3_PROVIDER: z.string().optional().default(''),
  S3_ENDPOINT: z.string().optional().default(''),
  S3_REGION: z.string().optional().default('auto'),
  S3_BUCKET: z.string().optional().default(''),
  S3_ACCESS_KEY_ID: z.string().optional().default(''),
  S3_SECRET_ACCESS_KEY: z.string().optional().default(''),

  GOOGLE_CLIENT_ID: z.string().optional().default(''),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(''),
  // Full URL registered in Google Cloud Console, e.g. http://localhost:4003/api/v1/auth/google/callback
  GOOGLE_REDIRECT_URI: z.string().optional().default(''),
  // Full URL registered in Google Cloud Console for the Calendar-linking flow
  // (distinct from GOOGLE_REDIRECT_URI, which is the login flow's callback),
  // e.g. http://localhost:4003/api/v1/integrations/google-calendar/callback
  GOOGLE_CALENDAR_REDIRECT_URI: z.string().optional().default(''),
  // 32-byte key (as a 64-char hex string) used to encrypt OAuth refresh
  // tokens at rest in integration_credentials. Generate with:
  //   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
  // Optional so the app still boots without Calendar integration configured;
  // IntegrationCredentialsRepository refuses to encrypt/decrypt without it.
  INTEGRATION_ENCRYPTION_KEY: z
    .string()
    .optional()
    .default('')
    .refine((v) => v === '' || /^[0-9a-f]{64}$/i.test(v), {
      message: 'INTEGRATION_ENCRYPTION_KEY must be a 64-character hex string (32 bytes)',
    }),

  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  LOG_PRETTY: z.coerce.boolean().default(true),
  LOG_REDACT: z.coerce.boolean().default(true),

  QUEUE_EMAIL_ATTEMPTS: z.coerce.number().int().positive().default(5),
  QUEUE_WORKER_CONCURRENCY: z.coerce.number().int().positive().default(5),
  QUEUE_DEFAULT_BACKOFF_MS: z.coerce.number().int().positive().default(30000),

  DEFAULT_TIMEZONE: z.string().default('Asia/Kolkata'),
  DEFAULT_CURRENCY: z.string().default('INR'),
});

type RawEnv = z.infer<typeof rawEnvSchema>;

function buildDatabaseUrl(raw: RawEnv): string {
  const credentials = `${encodeURIComponent(raw.DB_USER)}:${encodeURIComponent(raw.DB_PASSWORD)}`;
  const sslParam = raw.DB_SSLMODE === 'disable' ? '' : `?sslmode=${raw.DB_SSLMODE}`;
  return `postgres://${credentials}@${raw.DB_HOST}:${raw.DB_PORT}/${raw.DB_NAME}${sslParam}`;
}

function buildRedisUrl(raw: RawEnv): string {
  const scheme = raw.REDIS_TLS ? 'rediss' : 'redis';
  const auth = raw.REDIS_PASSWORD
    ? `${encodeURIComponent(raw.REDIS_USERNAME || 'default')}:${encodeURIComponent(raw.REDIS_PASSWORD)}@`
    : '';
  return `${scheme}://${auth}${raw.REDIS_HOST}:${raw.REDIS_PORT}`;
}

function loadEnv() {
  const parsed = rawEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    // eslint-disable-next-line no-console
    console.error(`Invalid environment configuration:\n${issues}`);
    process.exit(1);
  }

  const raw = parsed.data;

  return {
    ...raw,
    DATABASE_URL: buildDatabaseUrl(raw),
    DATABASE_POOL_MAX: raw.DB_POOL_MAX,
    REDIS_URL: buildRedisUrl(raw),
    SMTP_USER: raw.SMTP_USERNAME,
    SMTP_PASS: raw.SMTP_PASSWORD,
    RAZORPAY_KEY_SECRET: raw.RAZORPAY_SECRET,
  };
}

export const env = loadEnv();
export type Env = typeof env;

export const isProduction = env.NODE_ENV === 'production';
export const isTest = env.NODE_ENV === 'test';
export const isDevelopment = env.NODE_ENV === 'development';

export const integrationsEnabled = {
  email: Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS),
  whatsapp: Boolean(env.META_ACCESS_TOKEN && env.META_PHONE_NUMBER_ID && env.META_APP_SECRET),
  razorpay: Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET),
  s3: Boolean(env.S3_BUCKET && env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY),
  googleCalendar: Boolean(
    env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.INTEGRATION_ENCRYPTION_KEY,
  ),
};
