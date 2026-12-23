import { describe, it, expect } from 'vitest';
import {
  calculateProrationCreditsAndDebits,
  validateProrationAdjustmentLimit,
  formatAdjustmentSummary,
} from '../src/billing-proration-adjust.js';

describe('calculateProrationCreditsAndDebits', () => {
  it('should return a charge action when debit is greater than credit', () => {
    const result = calculateProrationCreditsAndDebits(100, 200);
    expect(result).toEqual({ netBalanceCents: 100, actionRequired: 'charge' });
  });

  it('should return a credit action when credit is greater than debit', () => {
    const result = calculateProrationCreditsAndDebits(200, 100);
    expect(result).toEqual({ netBalanceCents: 100, actionRequired: 'credit' });
  });

  it('should return none action when credit equals debit', () => {
    const result = calculateProrationCreditsAndDebits(100, 100);
    expect(result).toEqual({ netBalanceCents: 0, actionRequired: 'none' });
  });

  it('should throw an error for negative inputs', () => {
    expect(() => calculateProrationCreditsAndDebits(-10, 100)).toThrow('Credits and debits cannot be negative');
    expect(() => calculateProrationCreditsAndDebits(100, -10)).toThrow('Credits and debits cannot be negative');
  });
});

describe('validateProrationAdjustmentLimit', () => {
  it('should return true when adjustment is within limit', () => {
    expect(validateProrationAdjustmentLimit(50, 100)).toBe(true);
    expect(validateProrationAdjustmentLimit(100, 100)).toBe(true);
  });

  it('should throw an error when adjustment exceeds limit', () => {
    expect(() => validateProrationAdjustmentLimit(150, 100)).toThrow('Proration adjustment exceeds maximum allowed limit');
  });

  it('should handle negative adjustments correctly against absolute limit', () => {
    expect(validateProrationAdjustmentLimit(-50, 100)).toBe(true);
    expect(() => validateProrationAdjustmentLimit(-150, 100)).toThrow('Proration adjustment exceeds maximum allowed limit');
  });
});

describe('formatAdjustmentSummary', () => {
  it('should format the summary string correctly', () => {
    expect(formatAdjustmentSummary(1234, 'charge')).toBe('Proration net balance: $12.34 (charge)');
    expect(formatAdjustmentSummary(50, 'credit')).toBe('Proration net balance: $0.50 (credit)');
    expect(formatAdjustmentSummary(0, 'none')).toBe('Proration net balance: $0.00 (none)');
  });
});
