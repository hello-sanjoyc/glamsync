import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { env } from '../../config/env.js';
import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/error-codes.js';

/**
 * AES-256-GCM at-rest encryption for third-party secrets we must hold long
 * enough to use again later — e.g. a Google Calendar OAuth refresh token in
 * integration_credentials.encryptedPayload. Unlike the password/session
 * tokens in tokens.ts (which are hashed — we never need the original back),
 * these must be recoverable, so hashing does not apply here.
 *
 * Output format: `${ivHex}:${authTagHex}:${ciphertextHex}`, kept as a single
 * string so it drops straight into a `text` column without a second field.
 */

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH_BYTES = 12; // 96-bit IV is the GCM-recommended size

function getKey(): Buffer {
  if (!env.INTEGRATION_ENCRYPTION_KEY) {
    throw AppError.serviceUnavailable(
      ERROR_CODES.SERVICE_UNAVAILABLE,
      'INTEGRATION_ENCRYPTION_KEY is not configured; integration credentials cannot be stored',
    );
  }
  return Buffer.from(env.INTEGRATION_ENCRYPTION_KEY, 'hex');
}

export function encryptSecret(plaintext: string): string {
  const iv = randomBytes(IV_LENGTH_BYTES);
  const cipher = createCipheriv(ALGORITHM, getKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${ciphertext.toString('hex')}`;
}

export function decryptSecret(encoded: string): string {
  const parts = encoded.split(':');
  const [ivHex, authTagHex, ciphertextHex] = parts;
  if (parts.length !== 3 || !ivHex || !authTagHex || !ciphertextHex) {
    throw AppError.internal('INTEGRATION_CREDENTIAL_CORRUPT', 'Stored integration credential is malformed');
  }
  const decipher = createDecipheriv(ALGORITHM, getKey(), Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(ciphertextHex, 'hex')),
    decipher.final(),
  ]);
  return plaintext.toString('utf8');
}
