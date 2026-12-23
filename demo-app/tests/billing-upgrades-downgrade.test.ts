import { describe, it, expect } from 'vitest';
import {
  validateDowngradeEffectiveDate,
  computeDowngradeFeeRefund,
  formatDowngradeNotice,
} from '../src/billing-upgrades-downgrade.js';

describe('billing-upgrades-downgrade', () => {
  describe('validateDowngradeEffectiveDate', () => {
    it('should return true for valid timestamps where requested <= current period end', () => {
      expect(validateDowngradeEffectiveDate(1000, 500)).toBe(true);
      expect(validateDowngradeEffectiveDate(1000, 1000)).toBe(true);
    });

    it('should throw if currentPeriodEndTimestamp is non-positive', () => {
      expect(() => validateDowngradeEffectiveDate(0, 500)).toThrow('Timestamps must be positive');
      expect(() => validateDowngradeEffectiveDate(-100, 500)).toThrow('Timestamps must be positive');
    });

    it('should throw if requestedTimestamp is non-positive', () => {
      expect(() => validateDowngradeEffectiveDate(1000, 0)).toThrow('Timestamps must be positive');
      expect(() => validateDowngradeEffectiveDate(1000, -50)).toThrow('Timestamps must be positive');
    });

    it('should throw if requestedTimestamp exceeds currentPeriodEndTimestamp', () => {
      expect(() => validateDowngradeEffectiveDate(1000, 1001)).toThrow(
        'Downgrade effective date cannot exceed current period end'
      );
    });
  });

  describe('computeDowngradeFeeRefund', () => {
    it('should calculate refund correctly for valid parameters', () => {
      expect(computeDowngradeFeeRefund(1000, 15, 30)).toBe(500); // 30-15 = 15 unused days, 1000/30 * 15 = 500
      expect(computeDowngradeFeeRefund(3000, 10, 30)).toBe(2000); // 20 unused days, 3000/30 * 20 = 2000
      expect(computeDowngradeFeeRefund(0, 10, 30)).toBe(0);
      expect(computeDowngradeFeeRefund(1000, 30, 30)).toBe(0); // 0 unused days
      expect(computeDowngradeFeeRefund(1000, 0, 30)).toBe(1000); // all unused days
    });

    it('should throw if originalPriceCents is negative', () => {
      expect(() => computeDowngradeFeeRefund(-10, 10, 30)).toThrow('Invalid downgrade refund parameters');
    });

    it('should throw if totalDays is non-positive', () => {
      expect(() => computeDowngradeFeeRefund(1000, 10, 0)).toThrow('Invalid downgrade refund parameters');
      expect(() => computeDowngradeFeeRefund(1000, 10, -5)).toThrow('Invalid downgrade refund parameters');
    });

    it('should throw if usedDays is negative', () => {
      expect(() => computeDowngradeFeeRefund(1000, -1, 30)).toThrow('Invalid downgrade refund parameters');
    });

    it('should throw if usedDays exceeds totalDays', () => {
      expect(() => computeDowngradeFeeRefund(1000, 31, 30)).toThrow('Invalid downgrade refund parameters');
    });
  });

  describe('formatDowngradeNotice', () => {
    it('should format notice string correctly', () => {
      expect(formatDowngradeNotice('Pro', 1672531199)).toBe(
        'Downgrade to Pro scheduled for timestamp 1672531199.'
      );
    });

    it('should throw if planName is empty or falsy', () => {
      expect(() => formatDowngradeNotice('', 1672531199)).toThrow(
        'Plan name and effective timestamp required'
      );
      expect(() => formatDowngradeNotice(undefined as unknown as string, 1672531199)).toThrow(
        'Plan name and effective timestamp required'
      );
    });

    it('should throw if effectiveTimestamp is non-positive', () => {
      expect(() => formatDowngradeNotice('Pro', 0)).toThrow(
        'Plan name and effective timestamp required'
      );
      expect(() => formatDowngradeNotice('Pro', -100)).toThrow(
        'Plan name and effective timestamp required'
      );
    });
  });
});
