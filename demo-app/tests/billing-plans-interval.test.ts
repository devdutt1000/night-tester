import { describe, it, expect } from 'vitest';
import {
  validatePlanIntervalTransition,
  computeIntervalConversionCredit,
  formatIntervalTransitionSummary
} from '../src/billing-plans-interval.js';

describe('billing-plans-interval', () => {
  describe('validatePlanIntervalTransition', () => {
    it('should return true for valid transitions', () => {
      expect(validatePlanIntervalTransition('monthly', 'yearly')).toBe(true);
      expect(validatePlanIntervalTransition('yearly', 'monthly')).toBe(true);
    });

    it('should throw an error if intervals are the same', () => {
      expect(() => validatePlanIntervalTransition('monthly', 'monthly')).toThrow('Old and new intervals must differ for interval transition');
      expect(() => validatePlanIntervalTransition('yearly', 'yearly')).toThrow('Old and new intervals must differ for interval transition');
    });
  });

  describe('computeIntervalConversionCredit', () => {
    it('should calculate yearly to monthly conversion correctly', () => {
      const price = 1200;
      expect(computeIntervalConversionCredit(price, 'yearly', 'monthly')).toBe(100);
    });

    it('should calculate monthly to yearly conversion correctly', () => {
      const price = 100;
      expect(computeIntervalConversionCredit(price, 'monthly', 'yearly')).toBe(1200);
    });

    it('should handle rounding correctly', () => {
      // 1000 / 12 = 83.33 -> 83
      expect(computeIntervalConversionCredit(1000, 'yearly', 'monthly')).toBe(83);
    });

    it('should throw an error for negative prices', () => {
      expect(() => computeIntervalConversionCredit(-100, 'yearly', 'monthly')).toThrow('Price cannot be negative');
    });

    it('should throw an error if intervals are the same', () => {
      expect(() => computeIntervalConversionCredit(100, 'monthly', 'monthly')).toThrow('Old and new intervals must differ for interval transition');
    });
  });

  describe('formatIntervalTransitionSummary', () => {
    it('should return the correct summary string', () => {
      expect(formatIntervalTransitionSummary('monthly', 'yearly')).toBe('Transitioning subscription from monthly to yearly billing interval.');
    });
  });
});
