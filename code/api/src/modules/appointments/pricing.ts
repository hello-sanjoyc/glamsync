import { addMinor, percentageOfMinor } from '../../common/money/money.js';

export interface PricedLineItem {
  nameSnapshot: string;
  serviceId?: string;
  packageId?: string;
  durationMinutes: number;
  quantity: number;
  unitPriceMinor: number;
  lineTotalMinor: number;
}

export interface PricingTotals {
  subtotalMinor: number;
  discountMinor: number;
  taxMinor: number;
  totalMinor: number;
}

/**
 * Computes order totals from already-priced line items (unit prices are
 * resolved server-side from the current service/package record at booking
 * time and then frozen as an immutable snapshot on the appointment —
 * never trust a client-supplied price).
 */
export function computeTotals(
  items: PricedLineItem[],
  taxPercentage: number,
  discountMinor = 0,
): PricingTotals {
  const subtotalMinor = items.reduce((sum, item) => addMinor(sum, item.lineTotalMinor), 0);
  const taxableAmount = Math.max(0, subtotalMinor - discountMinor);
  const taxMinor = taxPercentage > 0 ? percentageOfMinor(taxableAmount, taxPercentage) : 0;
  const totalMinor = addMinor(taxableAmount, taxMinor);

  return { subtotalMinor, discountMinor, taxMinor, totalMinor };
}
