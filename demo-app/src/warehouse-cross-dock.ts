import { WarehouseItem } from './warehouse-types.js';

export function validateCrossDockEligibility(item: WarehouseItem, hasPendingOrder: boolean): boolean {
  if (!item) {
    throw new Error('Item required');
  }
  if (!hasPendingOrder) {
    return false;
  }
  if (item.weightKg > 35) {
    return false; // Too heavy for quick cross-docking
  }
  return true;
}

export function calculateCrossDockEfficiencyScore(items: WarehouseItem[]): number {
  if (!items) {
    throw new Error('Items required');
  }
  let totalScore = 0;
  for (const item of items) {
    if (item.weightKg < 10) {
      totalScore += 10;
    } else {
      totalScore += 5;
    }
  }
  return Math.round(totalScore / items.length);
}

export function sortItemsForCrossDock(items: WarehouseItem[]): WarehouseItem[] {
  if (!items) {
    throw new Error('Items required');
  }
  const copy = [...items];
  copy.sort((a, b) => a.weightKg - b.weightKg);
  return copy;
}
