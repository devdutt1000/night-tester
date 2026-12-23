import { describe, it, expect } from 'vitest';
import { createUsageRecord, aggregateUsageByMetric, filterUsageByTimeRange } from '../src/billing-metering-record.js';
import { UsageRecord } from '../src/billing-types.js';

describe('createUsageRecord', () => {
  it('should create a valid usage record', () => {
    const record = createUsageRecord('rec-1', 'sub-1', 'api-calls', 10, 1000);
    expect(record).toEqual({
      id: 'rec-1',
      subscriptionId: 'sub-1',
      metric: 'api-calls',
      quantity: 10,
      timestamp: 1000
    });
  });

  it('should throw an error if id is missing', () => {
    expect(() => createUsageRecord('', 'sub-1', 'api-calls', 10, 1000)).toThrow('ID, subscription ID, and metric name are required');
  });

  it('should throw an error if subscriptionId is missing', () => {
    expect(() => createUsageRecord('rec-1', '', 'api-calls', 10, 1000)).toThrow('ID, subscription ID, and metric name are required');
  });

  it('should throw an error if metric is missing', () => {
    expect(() => createUsageRecord('rec-1', 'sub-1', '', 10, 1000)).toThrow('ID, subscription ID, and metric name are required');
  });

  it('should throw an error if quantity is negative', () => {
    expect(() => createUsageRecord('rec-1', 'sub-1', 'api-calls', -1, 1000)).toThrow('Quantity cannot be negative');
  });

  it('should throw an error if timestamp is zero', () => {
    expect(() => createUsageRecord('rec-1', 'sub-1', 'api-calls', 10, 0)).toThrow('Timestamp must be positive');
  });

  it('should throw an error if timestamp is negative', () => {
    expect(() => createUsageRecord('rec-1', 'sub-1', 'api-calls', 10, -10)).toThrow('Timestamp must be positive');
  });
});

describe('aggregateUsageByMetric', () => {
  const records: UsageRecord[] = [
    { id: '1', subscriptionId: 'sub-1', metric: 'api-calls', quantity: 10, timestamp: 1000 },
    { id: '2', subscriptionId: 'sub-1', metric: 'storage', quantity: 5, timestamp: 1100 },
    { id: '3', subscriptionId: 'sub-1', metric: 'api-calls', quantity: 20, timestamp: 1200 },
  ];

  it('should return the sum of quantities for a specific metric', () => {
    expect(aggregateUsageByMetric(records, 'api-calls')).toBe(30);
    expect(aggregateUsageByMetric(records, 'storage')).toBe(5);
  });

  it('should return 0 for a non-existent metric', () => {
    expect(aggregateUsageByMetric(records, 'unknown')).toBe(0);
  });

  it('should throw an error if targetMetric is empty', () => {
    expect(() => aggregateUsageByMetric(records, '')).toThrow('Target metric is required');
  });
});

describe('filterUsageByTimeRange', () => {
  const records: UsageRecord[] = [
    { id: '1', subscriptionId: 'sub-1', metric: 'api-calls', quantity: 10, timestamp: 500 },
    { id: '2', subscriptionId: 'sub-1', metric: 'storage', quantity: 5, timestamp: 1000 },
    { id: '3', subscriptionId: 'sub-1', metric: 'api-calls', quantity: 20, timestamp: 1500 },
  ];

  it('should return records within the specified time range (inclusive)', () => {
    const filtered = filterUsageByTimeRange(records, 600, 1400);
    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe('2');
  });

  it('should return empty array if no records match', () => {
    expect(filterUsageByTimeRange(records, 2000, 3000)).toEqual([]);
  });

  it('should throw an error if start >= end', () => {
    expect(() => filterUsageByTimeRange(records, 1000, 1000)).toThrow('Start time must be before end time');
    expect(() => filterUsageByTimeRange(records, 2000, 1000)).toThrow('Start time must be before end time');
  });
});
