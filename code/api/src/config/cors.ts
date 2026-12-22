import { env } from './env.js';

export function getAllowedOrigins(): string[] {
  return env.ALLOWED_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function buildCorsOriginValidator() {
  const allowed = new Set(getAllowedOrigins());

  return (origin: string | undefined, callback: (err: Error | null, allow: boolean) => void): void => {
    if (!origin || allowed.has(origin)) {
      callback(null, true);
      return;
    }
    callback(null, false);
  };
}
