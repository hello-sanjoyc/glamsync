import { describe, it, expect } from 'vitest';
import {
  addMinor,
  subtractMinor,
  multiplyMinorByQuantity,
  percentageOfMinor,
  isValidMoneyValue,
} from '../../common/money/money.js';

describe('money utilities', () => {
  it('adds minor units as integers', () => {
    expect(addMinor(1050, 250)).toBe(1300);
  });

  it('subtracts minor units as integers', () => {
    expect(subtractMinor(1300, 250)).toBe(1050);
  });

  it('multiplies minor units by quantity without floating point drift', () => {
    expect(multiplyMinorByQuantity(333, 3)).toBe(999);
  });

  it('computes percentage of a minor amount, rounding to nearest integer', () => {
    expect(percentageOfMinor(10000, 18)).toBe(1800);
    expect(percentageOfMinor(999, 18)).toBe(180);
  });

  it('rejects negative or non-integer money values', () => {
    expect(isValidMoneyValue(100)).toBe(true);
    expect(isValidMoneyValue(-1)).toBe(false);
    expect(isValidMoneyValue(1.5)).toBe(false);
  });
});
