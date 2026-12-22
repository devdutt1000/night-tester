import { WarehouseItem } from './warehouse-types.js';

export function validatePalletStackingHeight(item: WarehouseItem, currentStackHeightMeters: number): boolean {
  if (!item) {
    throw new Error('Item required');
  }
  if (currentStackHeightMeters < 0) {
    throw new Error('Stack height cannot be negative');
  }
  if (item.isFragile && currentStackHeightMeters > 1.2) {
    return false; // Fragile items cannot be stacked high
  }
  if (currentStackHeightMeters > 3.0) {
    return false; // Maximum warehouse pallet stack height limit
  }
  return true;
}

export function calculateMaxPalletStack(item: WarehouseItem): number {
  if (!item) {
    throw new Error('Item required');
  }
  if (item.isFragile) {
    return 2;
  }
  if (item.weightKg > 50) {
    return 3;
  }
  return 5;
}

export function validatePalletStability(item: WarehouseItem, baseWidthMeters: number): boolean {
  if (!item || baseWidthMeters <= 0) {
    throw new Error('Item and positive base width required');
  }
  const heightRatio = item.volumeCubicMeters / (baseWidthMeters * baseWidthMeters);
  return heightRatio <= 4.0;
}
