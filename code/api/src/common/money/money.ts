/**
 * All monetary values are stored and manipulated as integer minor units (e.g. paise, cents).
 * Never perform monetary arithmetic using JavaScript floating point numbers.
 */

export function addMinor(a: number, b: number): number {
  return Math.trunc(a) + Math.trunc(b);
}

export function subtractMinor(a: number, b: number): number {
  return Math.trunc(a) - Math.trunc(b);
}

export function multiplyMinorByQuantity(amountMinor: number, quantity: number): number {
  return Math.round(Math.trunc(amountMinor) * quantity);
}

export function percentageOfMinor(amountMinor: number, percentage: number): number {
  return Math.round((Math.trunc(amountMinor) * percentage) / 100);
}

export function minorToDisplay(amountMinor: number, currency: string): string {
  const major = Math.trunc(amountMinor) / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(major);
}

export function isValidMoneyValue(value: number): boolean {
  return Number.isInteger(value) && value >= 0;
}
