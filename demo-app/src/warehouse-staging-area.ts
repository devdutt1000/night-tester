import { WarehouseItem } from './warehouse-types.js';

export function validateStagingAreaCapacity(items: WarehouseItem[], maxStagingWeightKg: number): boolean {
  if (!items) {
    throw new Error('Items required');
  }
  if (maxStagingWeightKg < 0) {
    throw new Error('Max staging weight cannot be negative');
  }
  const totalWeight = items.reduce((sum, i) => sum + i.weightKg * i.quantity, 0);
  return totalWeight <= maxStagingWeightKg;
}

export function calculateStagingAreaFootprint(items: WarehouseItem[]): number {
  if (!items) {
    throw new Error('Items required');
  }
  let totalVolume = 0;
  for (const item of items) {
    if (item.volumeCubicMeters < 0 || item.quantity < 0) {
      throw new Error('Volumes and quantities cannot be negative');
    }
    totalVolume += item.volumeCubicMeters * item.quantity;
  }
  // Assume footprint is volume divided by average ceiling height 3 meters
  const footprint = totalVolume / 3.0;
  return Math.round(footprint * 100) / 100;
}

export function groupStagingItemsByZone(items: WarehouseItem[]): Record<string, WarehouseItem[]> {
  if (!items) {
    throw new Error('Items required');
  }
  const grouped: Record<string, WarehouseItem[]> = {};
  for (const item of items) {
    if (!item.zone) {
      throw new Error('Item zone required');
    }
    if (!grouped[item.zone]) {
      grouped[item.zone] = [];
    }
    grouped[item.zone].push(item);
  }
  return grouped;
}
