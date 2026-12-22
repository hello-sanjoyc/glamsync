import { randomBytes } from 'node:crypto';
import { hashToken } from '../../../common/security/tokens.js';

/**
 * Generates a short, URL-safe public booking reference plus a separate,
 * longer-lived opaque management token. The reference alone is NOT treated
 * as authorization for mutating actions (cancel/reschedule) — enumerable
 * booking identifiers must never double as auth, per the public booking API
 * requirements. Only the hashed management token (never the reference
 * alone) authorizes cancel/reschedule.
 */
export function generateBookingReference(): string {
  return randomBytes(6).toString('base64url');
}

export function generateManagementToken(): { rawToken: string; tokenHash: string } {
  const rawToken = randomBytes(32).toString('base64url');
  return { rawToken, tokenHash: hashToken(rawToken) };
}
