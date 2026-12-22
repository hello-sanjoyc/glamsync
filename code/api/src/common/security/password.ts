import argon2 from 'argon2';
import { randomUUID } from 'node:crypto';

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const;

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, ARGON2_OPTIONS);
}

export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}

let dummyHashPromise: Promise<string> | undefined;

/**
 * A stable Argon2id hash with no known matching password, generated once
 * lazily at first use. Used to perform a real hash-verification computation
 * even when no user record exists, so the login endpoint takes
 * approximately the same time whether or not the email is registered —
 * see verifyPasswordTimingSafe().
 */
function getDummyHash(): Promise<string> {
  if (!dummyHashPromise) {
    dummyHashPromise = hashPassword(randomUUID());
  }
  return dummyHashPromise;
}

/**
 * Verifies a password against a possibly-absent user record in
 * constant(ish) time: when no hash is available (the account doesn't
 * exist), this still performs a real Argon2id verification against a dummy
 * hash, so the response time does not leak whether the email is registered.
 */
export async function verifyPasswordTimingSafe(hash: string | undefined, password: string): Promise<boolean> {
  if (hash) {
    return verifyPassword(hash, password);
  }
  await verifyPassword(await getDummyHash(), password);
  return false;
}
