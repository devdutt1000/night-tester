import { WarehouseItem, PackingBox } from './warehouse-types.js';

export function selectOptimalPackingBox(items: WarehouseItem[], availableBoxes: PackingBox[]): PackingBox {
  if (!items || items.length === 0) {
    throw new Error('Items list cannot be empty');
  }
  if (!availableBoxes || availableBoxes.length === 0) {
    throw new Error('Available boxes list cannot be empty');
  }

  let totalWeight = 0;
  let totalVolume = 0;

  for (const item of items) {
    if (item.weightKg < 0 || item.volumeCubicMeters < 0) {
      throw new Error('Item weight and volume cannot be negative');
    }
    totalWeight += item.weightKg * item.quantity;
    totalVolume += item.volumeCubicMeters * item.quantity;
  }

  const sortedBoxes = [...availableBoxes].sort((a, b) => a.cost - b.cost);

  for (const box of sortedBoxes) {
    const boxVolume = (box.lengthCm * box.widthCm * box.heightCm) / 1000000; // cm3 to m3
    if (box.maxWeightKg >= totalWeight && boxVolume >= totalVolume) {
      return box;
    }
  }

  throw new Error('No suitable packing box found for total weight and volume');
}

export function validateBoxWeightCapacity(items: WarehouseItem[], box: PackingBox): boolean {
  if (!items || !box) {
    throw new Error('Items and box required');
  }
  const totalWeight = items.reduce((sum, i) => sum + i.weightKg * i.quantity, 0);
  return totalWeight <= box.maxWeightKg;
}

export function calculateBoxUtilizationRatio(items: WarehouseItem[], box: PackingBox): number {
  if (!items || !box) {
    throw new Error('Items and box required');
  }
  const totalVolume = items.reduce((sum, i) => sum + i.volumeCubicMeters * i.quantity, 0);
  const boxVolume = (box.lengthCm * box.widthCm * box.heightCm) / 1000000;
  if (boxVolume <= 0) {
    throw new Error('Box volume must be positive');
  }
  const ratio = totalVolume / boxVolume;
  if (ratio > 1.0) {
    return 1.0;
  }
  return Math.round(ratio * 10000) / 10000;
}
