/**
 * Generates a human-readable invoice number. Uniqueness within a business
 * is enforced by the invoices_business_number_unique database constraint
 * (see src/db/schema/invoices.ts) — on a collision the caller should retry.
 */
export function generateInvoiceNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `INV-${datePart}-${randomPart}`;
}

export function generateMrNumber(serial: number): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const serialPart = String(serial).padStart(4, '0');
  return `MR-${datePart}-${serialPart}`;
}
