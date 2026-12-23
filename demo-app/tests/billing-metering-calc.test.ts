import { describe, it, expect } from 'vitest';
import { calculateOverageCost, groupUsageBySubscription, validateUsageBatch } from '../src/billing-metering-calc.js';
import { UsageRecord } from '../src/billing-types.js';

describe('billing-metering-calc', () => {
  describe('calculateOverageCost', () => {
    it('should return 0 when total usage is less than or equal to included limit', () => {
      expect(calculateOverageCost(50, 100, 10)).toBe(0);
      expect(calculateOverageCost(100, 100, 10)).toBe(0);
    });

    it('should calculate correct overage cost', () => {
      expect(calculateOverageCost(150, 100, 10)).toBe(500);
    });

    it('should throw error for negative inputs', () => {
      expect(() => calculateOverageCost(100, -1, 10)).toThrow('Limits and unit prices cannot be negative');
      expect(() => calculateOverageCost(100, 100, -1)).toThrow('Limits and unit prices cannot be negative');
    });
  });

  describe('groupUsageBySubscription', () => {
    it('should group usage by subscriptionId', () => {
      const records: UsageRecord[] = [
        { id: '1', subscriptionId: 'sub1', metric: 'api', quantity: 10, timestamp: 123 },
        { id: '2', subscriptionId: 'sub2', metric: 'api', quantity: 5, timestamp: 123 },
        { id: '3', subscriptionId: 'sub1', metric: 'api', quantity: 20, timestamp: 123 },
      ];
      const result = groupUsageBySubscription(records);
      expect(result).toEqual({ sub1: 30, sub2: 5 });
    });

    it('should return empty object for empty records', () => {
      expect(groupUsageBySubscription([])).toEqual({});
    });
  });

  describe('validateUsageBatch', () => {
    it('should return true for valid batch', () => {
      const records: UsageRecord[] = [
        { id: '1', subscriptionId: 'sub1', metric: 'api', quantity: 10, timestamp: 123 },
      ];
      expect(validateUsageBatch(records)).toBe(true);
    });

    it('should throw error for empty batch', () => {
      expect(() => validateUsageBatch([])).toThrow('Batch cannot be empty');
    });

    it('should throw error for negative quantities', () => {
      const records: UsageRecord[] = [
        { id: '1', subscriptionId: 'sub1', metric: 'api', quantity: -1, timestamp: 123 },
      ];
      expect(() => validateUsageBatch(records)).toThrow('Negative quantity found in record 1');
    });
  });
});
