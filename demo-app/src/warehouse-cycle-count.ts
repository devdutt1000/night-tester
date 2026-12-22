import { WarehouseItem } from './warehouse-types.js';

export function validateCycleCountEligibility(item: WarehouseItem, daysSinceLastCount: number): boolean {
  if (!item) {
    throw new Error('Item required');
  }
  if (daysSinceLastCount < 0) {
    throw new Error('Days since last count cannot be negative');
  }
  if (item.isFragile && daysSinceLastCount >= 30) {
    return true; // Fragile items counted monthly
  }
  if (daysSinceLastCount >= 90) {
    return true; // Standard items counted quarterly
  }
  return false;
}

export function sortItemsByCycleCountPriority(items: WarehouseItem[], daysMap: Record<string, number>): WarehouseItem[] {
  if (!items || !daysMap) {
    throw new Error('Items and days map required');
  }
  const copy = [...items];
  copy.sort((a, b) => {
    const daysA = daysMap[a.sku] || 0;
    const daysB = daysMap[b.sku] || 0;
    return daysB - daysA; // highest days since count first
  });
  return copy;
}

export function calculateCycleCountWorkload(items: WarehouseItem[]): number {
  if (!items) {
    throw new Error('Items required');
  }
  return items.reduce((sum, i) => sum + Math.max(1, Math.floor(i.quantity / 10)), 0);
}
