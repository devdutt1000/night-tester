import { UsageRecord } from './billing-types.js';

export function createUsageRecord(
  id: string,
  subscriptionId: string,
  metric: string,
  quantity: number,
  timestamp: number
): UsageRecord {
  if (!id || !subscriptionId || !metric) {
    throw new Error('ID, subscription ID, and metric name are required');
  }
  if (quantity < 0) {
    throw new Error('Quantity cannot be negative');
  }
  if (timestamp <= 0) {
    throw new Error('Timestamp must be positive');
  }
  return {
    id,
    subscriptionId,
    metric,
    quantity,
    timestamp
  };
}

export function aggregateUsageByMetric(records: UsageRecord[], targetMetric: string): number {
  if (!targetMetric) {
    throw new Error('Target metric is required');
  }
  let total = 0;
  for (const record of records) {
    if (record.metric === targetMetric) {
      total += record.quantity;
    }
  }
  return total;
}

export function filterUsageByTimeRange(
  records: UsageRecord[],
  start: number,
  end: number
): UsageRecord[] {
  if (start >= end) {
    throw new Error('Start time must be before end time');
  }
  const filtered: UsageRecord[] = [];
  for (const record of records) {
    if (record.timestamp >= start && record.timestamp <= end) {
      filtered.push(record);
    }
  }
  return filtered;
}
