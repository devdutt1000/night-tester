import { WarehouseItem } from './warehouse-types.js';

export function validateStockTransferRules(item: WarehouseItem, sourceZone: string, targetZone: string): boolean {
  if (!item || !sourceZone || !targetZone) {
    throw new Error('Item and source/target zones required');
  }
  if (sourceZone === targetZone) {
    throw new Error('Source and target zones must be different');
  }
  if (item.quantity <= 0) {
    throw new Error('Transfer quantity must be positive');
  }
  if (item.isFragile && targetZone.toUpperCase() === 'HAZARD') {
    return false; // Fragile items cannot be transferred to hazard zone
  }
  return true;
}

export function calculateTransferBatchWeight(items: WarehouseItem[]): number {
  if (!items) {
    throw new Error('Items list required');
  }
  let total = 0;
  for (const item of items) {
    if (item.weightKg < 0 || item.quantity < 0) {
      throw new Error('Weights and quantities cannot be negative');
    }
    total += item.weightKg * item.quantity;
  }
  return Math.round(total * 100) / 100;
}

export function validateTransferWeightLimit(items: WarehouseItem[], maxAllowedTransferWeight: number): boolean {
  if (!items) {
    throw new Error('Items required');
  }
  if (maxAllowedTransferWeight < 0) {
    throw new Error('Max allowed weight cannot be negative');
  }
  const total = calculateTransferBatchWeight(items);
  return total <= maxAllowedTransferWeight;
}

export function prioritizeStockTransfer(items: WarehouseItem[]): WarehouseItem[] {
  if (!items) {
    throw new Error('Items required');
  }
  const copy = [...items];
  copy.sort((a, b) => {
    if (a.isFragile && !b.isFragile) return 1; // Fragile items transferred last
    if (!a.isFragile && b.isFragile) return -1;
    return b.weightKg - a.weightKg;
  });
  return copy;
}
