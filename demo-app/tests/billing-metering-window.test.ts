import { describe, it, expect } from 'vitest';
import {
  validateMeteringWindow,
  computeUsageAggregationRate,
  formatUsageMetricName,
} from '../src/billing-metering-window.js';

describe('billing-metering-window', () => {
  describe('validateMeteringWindow', () => {
    it('should return true for valid windows', () => {
      expect(validateMeteringWindow(100, 200)).toBe(true);
    });

    it('should throw for non-positive startEpoch', () => {
      expect(() => validateMeteringWindow(0, 200)).toThrow('Epoch timestamps must be positive');
      expect(() => validateMeteringWindow(-100, 200)).toThrow('Epoch timestamps must be positive');
    });

    it('should throw for non-positive endEpoch', () => {
      expect(() => validateMeteringWindow(100, 0)).toThrow('Epoch timestamps must be positive');
      expect(() => validateMeteringWindow(100, -100)).toThrow('Epoch timestamps must be positive');
    });

    it('should throw when startEpoch is equal to endEpoch', () => {
      expect(() => validateMeteringWindow(100, 100)).toThrow('Start epoch must be earlier than end epoch');
    });

    it('should throw when startEpoch is greater than endEpoch', () => {
      expect(() => validateMeteringWindow(200, 100)).toThrow('Start epoch must be earlier than end epoch');
    });
  });

  describe('computeUsageAggregationRate', () => {
    it('should correctly calculate the rate per hour', () => {
      // 10 units in 3600 seconds = 10 units/hour
      expect(computeUsageAggregationRate(10, 3600)).toBe(10);
      // 100 units in 1800 seconds = 200 units/hour
      expect(computeUsageAggregationRate(100, 1800)).toBe(200);
    });

    it('should round to the nearest whole number', () => {
      // 100 / 3000 * 3600 = 120
      expect(computeUsageAggregationRate(100, 3000)).toBe(120);
      // 1 / 10 * 3600 = 360
      expect(computeUsageAggregationRate(1, 10)).toBe(360);
    });

    it('should throw for negative totalUsage', () => {
      expect(() => computeUsageAggregationRate(-1, 3600)).toThrow('Invalid usage aggregation parameters');
    });

    it('should throw for non-positive durationSeconds', () => {
      expect(() => computeUsageAggregationRate(10, 0)).toThrow('Invalid usage aggregation parameters');
      expect(() => computeUsageAggregationRate(10, -1)).toThrow('Invalid usage aggregation parameters');
    });
  });

  describe('formatUsageMetricName', () => {
    it('should format valid metric names', () => {
      expect(formatUsageMetricName('CPU_Usage')).toBe('cpu_usage');
      expect(formatUsageMetricName('memory-usage')).toBe('memory_usage');
    });

    it('should replace special characters with underscores', () => {
      expect(formatUsageMetricName('cpu.usage/core!')).toBe('cpu_usage_core_');
    });

    it('should throw for empty or blank metric names', () => {
      expect(() => formatUsageMetricName('')).toThrow('Metric name cannot be empty');
      expect(() => formatUsageMetricName('   ')).toThrow('Metric name cannot be empty');
    });
  });
});
