import { randomInt } from 'node:crypto';

/**
 * Generates a human-readable appointment number. Uniqueness within a
 * business is enforced by the appointments_business_number_unique database
 * constraint (see src/db/schema/appointments.ts) — on a collision the
 * caller should retry with a freshly generated number.
 */
export function generateAppointmentNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = randomInt(1000, 9999);
  return `APT-${datePart}-${randomPart}`;
}
