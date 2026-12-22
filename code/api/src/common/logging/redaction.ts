export const REDACTION_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'res.headers["set-cookie"]',
  'password',
  'passwordHash',
  'password_hash',
  'token',
  'accessToken',
  'refreshToken',
  'refresh_token',
  'refreshTokenHash',
  'smtpPass',
  'SMTP_PASS',
  'SMTP_PASSWORD',
  'DB_PASSWORD',
  'REDIS_PASSWORD',
  'RAZORPAY_SECRET',
  'RAZORPAY_KEY_SECRET',
  'S3_SECRET_ACCESS_KEY',
  'META_APP_SECRET',
  'META_ACCESS_TOKEN',
  '*.password',
  '*.passwordHash',
  '*.token',
  '*.accessToken',
  '*.refreshToken',
  '*.apiKey',
  '*.secret',
  '*.authorization',
  '*.cardNumber',
  '*.cvv',
];

export function redactSensitiveObject<T extends Record<string, unknown>>(input: T): T {
  const sensitiveKeys = new Set([
    'password',
    'passwordhash',
    'token',
    'accesstoken',
    'refreshtoken',
    'secret',
    'authorization',
    'cardnumber',
    'cvv',
    'apikey',
  ]);

  const clone: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (sensitiveKeys.has(key.toLowerCase())) {
      clone[key] = '[REDACTED]';
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      clone[key] = redactSensitiveObject(value as Record<string, unknown>);
    } else {
      clone[key] = value;
    }
  }
  return clone as T;
}
