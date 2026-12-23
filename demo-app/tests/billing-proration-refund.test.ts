import { describe, it, expect } from 'vitest';
import {
  calculateProrationRefundTier,
  computeTieredRefundAmount,
  formatRefundTierMessage,
} from '../src/billing-proration-refund.js';

describe('calculateProrationRefundTier', () => {
  it('returns full refund tier when ratio is >= 0.8', () => {
    expect(calculateProrationRefundTier(8, 10)).toBe('full');
    expect(calculateProrationRefundTier(10, 10)).toBe('full');
    expect(calculateProrationRefundTier(80, 100)).toBe('full');
  });

  it('returns partial refund tier when ratio is between 0.2 and 0.8', () => {
    expect(calculateProrationRefundTier(2, 10)).toBe('partial');
    expect(calculateProrationRefundTier(5, 10)).toBe('partial');
    expect(calculateProrationRefundTier(7, 10)).toBe('partial');
    expect(calculateProrationRefundTier(20, 100)).toBe('partial');
    expect(calculateProrationRefundTier(79, 100)).toBe('partial');
  });

  it('returns none refund tier when ratio is < 0.2', () => {
    expect(calculateProrationRefundTier(0, 10)).toBe('none');
    expect(calculateProrationRefundTier(1, 10)).toBe('none');
    expect(calculateProrationRefundTier(19, 100)).toBe('none');
  });

  it('throws error for invalid parameters (totalDays <= 0)', () => {
    expect(() => calculateProrationRefundTier(5, 0)).toThrow('Invalid refund tier parameters');
    expect(() => calculateProrationRefundTier(5, -5)).toThrow('Invalid refund tier parameters');
  });

  it('throws error for invalid parameters (daysRemaining < 0 or > totalDays)', () => {
    expect(() => calculateProrationRefundTier(-1, 10)).toThrow('Invalid refund tier parameters');
    expect(() => calculateProrationRefundTier(11, 10)).toThrow('Invalid refund tier parameters');
  });
});

describe('computeTieredRefundAmount', () => {
  it('returns full plan price for full tier', () => {
    expect(computeTieredRefundAmount(1000, 'full')).toBe(1000);
    expect(computeTieredRefundAmount(0, 'full')).toBe(0);
  });

  it('returns rounded half plan price for partial tier', () => {
    expect(computeTieredRefundAmount(1000, 'partial')).toBe(500);
    expect(computeTieredRefundAmount(1001, 'partial')).toBe(501);
    expect(computeTieredRefundAmount(1002, 'partial')).toBe(501);
  });

  it('returns zero for none tier or default', () => {
    expect(computeTieredRefundAmount(1000, 'none')).toBe(0);
    expect(computeTieredRefundAmount(1000, 'unknown' as any)).toBe(0);
  });

  it('throws error for negative plan price', () => {
    expect(() => computeTieredRefundAmount(-1, 'full')).toThrow('Plan price cannot be negative');
  });
});

describe('formatRefundTierMessage', () => {
  it('formats the refund tier message correctly', () => {
    expect(formatRefundTierMessage('full')).toBe('Refund tier applied: full');
    expect(formatRefundTierMessage('partial')).toBe('Refund tier applied: partial');
    expect(formatRefundTierMessage('none')).toBe('Refund tier applied: none');
  });
});
