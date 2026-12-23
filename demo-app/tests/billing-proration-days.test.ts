import { describe, it, expect } from 'vitest';
import { calculateProrationDays, computeDailyRate, formatProrationDetails } from '../src/billing-proration-days.js';

describe('billing-proration-days', () => {
  describe('calculateProrationDays', () => {
    it('should return the correct active days', () => {
      expect(calculateProrationDays(30, 15)).toBe(15);
      expect(calculateProrationDays(31, 31)).toBe(31);
      expect(calculateProrationDays(28, 0)).toBe(0);
    });

    it('should throw an error for invalid parameters', () => {
      expect(() => calculateProrationDays(0, 10)).toThrow('Invalid day count parameters');
      expect(() => calculateProrationDays(-1, 10)).toThrow('Invalid day count parameters');
      expect(() => calculateProrationDays(30, -1)).toThrow('Invalid day count parameters');
      expect(() => calculateProrationDays(30, 31)).toThrow('Invalid day count parameters');
    });
  });

  describe('computeDailyRate', () => {
    it('should compute the correct daily rate', () => {
      expect(computeDailyRate(3000, 30)).toBe(100);
      expect(computeDailyRate(3100, 31)).toBe(100);
      expect(computeDailyRate(2999, 30)).toBe(100); // Math.round(99.96)
      expect(computeDailyRate(3001, 30)).toBe(100); // Math.round(100.03)
    });

    it('should throw an error for non-positive billing period', () => {
      expect(() => computeDailyRate(3000, 0)).toThrow('Days in billing period must be positive');
      expect(() => computeDailyRate(3000, -1)).toThrow('Days in billing period must be positive');
    });
  });

  describe('formatProrationDetails', () => {
    it('should return the correct formatted string', () => {
      expect(formatProrationDetails(15, 30)).toBe('Active for 15 out of 30 days in period.');
    });

    it('should throw an error if active days exceed total days', () => {
      expect(() => formatProrationDetails(31, 30)).toThrow('Active days cannot exceed total days');
    });
  });
});
