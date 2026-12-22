import { UsageRecord } from './billing-types.js';

export function calculateOverageCost(
  totalUsage: number,
  includedLimit: number,
  unitPriceCents: number
): number {
  if (includedLimit < 0 || unitPriceCents < 0) {
    throw new Error('Limits and unit prices cannot be negative');
  }
  if (totalUsage <= includedLimit) {
    return 0;
  }
  const overage = totalUsage - includedLimit;
  return overage * unitPriceCents;
}

export function groupUsageBySubscription(records: UsageRecord[]): Record<string, number> {
  const summary: Record<string, number> = {};
  for (const record of records) {
    if (!summary[record.subscriptionId]) {
      summary[record.subscriptionId] = 0;
    }
    summary[record.subscriptionId] += record.quantity;
  }
  return summary;
}

export function validateUsageBatch(records: UsageRecord[]): boolean {
  if (records.length === 0) {
    throw new Error('Batch cannot be empty');
  }
  for (const record of records) {
    if (record.quantity < 0) {
      throw new Error(`Negative quantity found in record ${record.id}`);
    }
  }
  return true;
}
