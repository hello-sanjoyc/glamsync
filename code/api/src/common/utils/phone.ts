/**
 * Normalizes a phone number to digits-only (with a leading country code
 * digit string if present), suitable for consistent lookup/uniqueness
 * comparisons. This is intentionally simple (no full E.164 library) —
 * it strips everything except digits and a leading '+'.
 */
export function normalizePhone(input: string): string {
  const trimmed = input.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/[^\d]/g, '');
  return hasPlus ? `+${digits}` : digits;
}
