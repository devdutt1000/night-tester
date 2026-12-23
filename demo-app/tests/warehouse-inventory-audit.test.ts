import { describe, it, expect } from 'vitest';
import {
  validateInventoryDiscrepancy,
  calculateDiscrepancyPercentage,
  requiresInventoryAudit,
} from '../src/warehouse-inventory-audit.js';

describe('validateInventoryDiscrepancy', () => {
  it('returns true when system and physical quantities match', () => {
    expect(validateInventoryDiscrepancy(5, 5)).toBe(true);
    expect(validateInventoryDiscrepancy(0, 0)).toBe(true);
  });

  it('returns false when system and physical quantities differ', () => {
    expect(validateInventoryDiscrepancy(5, 4)).toBe(false);
    expect(validateInventoryDiscrepancy(4, 5)).toBe(false);
    expect(validateInventoryDiscrepancy(0, 1)).toBe(false);
  });

  it('throws when system quantity is negative', () => {
    expect(() => validateInventoryDiscrepancy(-1, 0)).toThrow('Quantities cannot be negative');
  });

  it('throws when physical quantity is negative', () => {
    expect(() => validateInventoryDiscrepancy(0, -1)).toThrow('Quantities cannot be negative');
  });

  it('throws when both quantities are negative', () => {
    expect(() => validateInventoryDiscrepancy(-2, -2)).toThrow('Quantities cannot be negative');
  });
});

describe('calculateDiscrepancyPercentage', () => {
  it('throws when system quantity is negative', () => {
    expect(() => calculateDiscrepancyPercentage(-1, 5)).toThrow('Quantities cannot be negative');
  });

  it('throws when physical quantity is negative', () => {
    expect(() => calculateDiscrepancyPercentage(5, -1)).toThrow('Quantities cannot be negative');
  });

  it('returns 0 when system and physical are both zero', () => {
    expect(calculateDiscrepancyPercentage(0, 0)).toBe(0);
  });

  it('returns 100 when system is zero and physical is non-zero', () => {
    expect(calculateDiscrepancyPercentage(0, 5)).toBe(100);
  });

  it('returns 0 when quantities match', () => {
    expect(calculateDiscrepancyPercentage(10, 10)).toBe(0);
  });

  it('computes a percentage when physical is below system', () => {
    expect(calculateDiscrepancyPercentage(10, 5)).toBe(50);
  });

  it('computes a percentage when physical is above system', () => {
    expect(calculateDiscrepancyPercentage(10, 15)).toBe(50);
  });

  it('rounds the result to two decimal places', () => {
    // 2/3 * 100 = 66.666... -> 66.67
    expect(calculateDiscrepancyPercentage(3, 1)).toBe(66.67);
    // 1/3 * 100 = 33.333... -> 33.33
    expect(calculateDiscrepancyPercentage(3, 2)).toBe(33.33);
  });

  it('handles discrepancies larger than 100 percent', () => {
    expect(calculateDiscrepancyPercentage(1, 1000)).toBe(99900);
  });

  it('handles a small discrepancy against a large system quantity', () => {
    expect(calculateDiscrepancyPercentage(200, 1)).toBe(99.5);
  });
});

describe('requiresInventoryAudit', () => {
  it('throws when the threshold is negative', () => {
    expect(() => requiresInventoryAudit(10, 10, -1)).toThrow('Threshold percent cannot be negative');
  });

  it('checks the threshold before the quantities', () => {
    expect(() => requiresInventoryAudit(-1, 0, -5)).toThrow('Threshold percent cannot be negative');
  });

  it('propagates the negative quantity error from the percentage calculation', () => {
    expect(() => requiresInventoryAudit(-1, 0, 10)).toThrow('Quantities cannot be negative');
    expect(() => requiresInventoryAudit(10, -1, 10)).toThrow('Quantities cannot be negative');
  });

  it('returns false when there is no discrepancy and threshold is zero', () => {
    expect(requiresInventoryAudit(10, 10, 0)).toBe(false);
  });

  it('returns false when discrepancy equals the threshold exactly', () => {
    expect(requiresInventoryAudit(10, 5, 50)).toBe(false);
  });

  it('returns true when discrepancy is just above the threshold', () => {
    expect(requiresInventoryAudit(10, 5, 49.99)).toBe(true);
  });

  it('returns true when discrepancy exceeds the threshold', () => {
    expect(requiresInventoryAudit(10, 4, 50)).toBe(true);
  });

  it('returns false for an empty system with zero physical stock', () => {
    expect(requiresInventoryAudit(0, 0, 0)).toBe(false);
  });

  it('treats a 100 percent discrepancy as not exceeding a 100 percent threshold', () => {
    expect(requiresInventoryAudit(0, 5, 100)).toBe(false);
    expect(requiresInventoryAudit(0, 5, 99)).toBe(true);
  });
});
