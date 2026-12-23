import { describe, it, expect } from 'vitest';
import {
  calculateTieredUsageCost,
  formatUsageReport,
  checkUsageThresholdAlert,
} from '../src/billing-metering-tiers.js';

describe('billing-metering-tiers', () => {
  describe('calculateTieredUsageCost', () => {
    it('should calculate cost correctly for a single tier', () => {
      const tiers = [{ threshold: 100, unitPriceCents: 10 }];
      expect(calculateTieredUsageCost(50, tiers)).toBe(500);
      expect(calculateTieredUsageCost(100, tiers)).toBe(1000);
    });

    it('should calculate cost correctly for multiple tiers', () => {
      const tiers = [
        { threshold: 50, unitPriceCents: 10 },
        { threshold: 150, unitPriceCents: 5 },
      ];
      // Usage 30: 30 * 10 = 300
      expect(calculateTieredUsageCost(30, tiers)).toBe(300);
      // Usage 60: 50 * 10 + 10 * 5 = 500 + 50 = 550
      expect(calculateTieredUsageCost(60, tiers)).toBe(550);
      // Usage 200: 50 * 10 + 100 * 5 = 500 + 500 = 1000
      expect(calculateTieredUsageCost(200, tiers)).toBe(1000);
    });

    it('should handle -1 as unlimited tier', () => {
      const tiers = [
        { threshold: 50, unitPriceCents: 10 },
        { threshold: -1, unitPriceCents: 2 },
      ];
      // Usage 60: 50 * 10 + 10 * 2 = 500 + 20 = 520
      expect(calculateTieredUsageCost(60, tiers)).toBe(520);
    });

    it('should throw error for negative total usage', () => {
      expect(() => calculateTieredUsageCost(-1, [{ threshold: 100, unitPriceCents: 10 }])).toThrow(
        'Total usage cannot be negative'
      );
    });

    it('should throw error for empty tiers list', () => {
      expect(() => calculateTieredUsageCost(10, [])).toThrow('Tiers list cannot be empty');
    });

    it('should throw error for non-increasing thresholds', () => {
      const tiers = [
        { threshold: 100, unitPriceCents: 10 },
        { threshold: 50, unitPriceCents: 5 },
      ];
      expect(() => calculateTieredUsageCost(150, tiers)).toThrow(
        'Tier thresholds must be strictly increasing'
      );
    });
  });

  describe('formatUsageReport', () => {
    it('should format report correctly', () => {
      expect(formatUsageReport('api-calls', 100, 5000)).toBe(
        'Usage for api-calls: 100 units totaling $50.00'
      );
    });

    it('should throw error for empty metric', () => {
      expect(() => formatUsageReport('', 100, 5000)).toThrow('Metric name required');
    });
  });

  describe('checkUsageThresholdAlert', () => {
    it('should return true when threshold is met', () => {
      expect(checkUsageThresholdAlert(80, 100, 80)).toBe(true);
      expect(checkUsageThresholdAlert(90, 100, 80)).toBe(true);
    });

    it('should return false when threshold is not met', () => {
      expect(checkUsageThresholdAlert(70, 100, 80)).toBe(false);
    });

    it('should throw error for non-positive limit', () => {
      expect(() => checkUsageThresholdAlert(10, 0, 50)).toThrow('Limit must be positive');
      expect(() => checkUsageThresholdAlert(10, -5, 50)).toThrow('Limit must be positive');
    });

    it('should throw error for invalid alert percentage', () => {
      expect(() => checkUsageThresholdAlert(10, 100, 0)).toThrow(
        'Alert percentage must be between 1 and 100'
      );
      expect(() => checkUsageThresholdAlert(10, 100, 101)).toThrow(
        'Alert percentage must be between 1 and 100'
      );
    });
  });
});
