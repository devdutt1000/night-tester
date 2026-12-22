import { WarehouseItem } from './warehouse-types.js';

export function validateAisleClearance(item: WarehouseItem, aisleWidthMeters: number): boolean {
  if (!item) {
    throw new Error('Item required');
  }
  if (aisleWidthMeters <= 0) {
    throw new Error('Aisle width must be positive');
  }
  if (item.weightKg > 200 && aisleWidthMeters < 2.5) {
    return false; // Heavy items require wider aisles for forklifts
  }
  return true;
}

export function calculateForkliftRequirement(item: WarehouseItem): boolean {
  if (!item) {
    throw new Error('Item required');
  }
  return item.weightKg > 25 || item.volumeCubicMeters > 0.5;
}

export function validateAisleTrafficLimit(currentPalletsInAisle: number, maxPalletsAllowed: number): boolean {
  if (currentPalletsInAisle < 0 || maxPalletsAllowed < 0) {
    throw new Error('Pallet counts cannot be negative');
  }
  return currentPalletsInAisle < maxPalletsAllowed;
}
