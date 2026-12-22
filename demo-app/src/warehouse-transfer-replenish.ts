import { WarehouseItem } from './warehouse-types.js';

export function validateStockReplenishmentTrigger(currentStock: number, reorderPoint: number): boolean {
  if (currentStock < 0 || reorderPoint < 0) {
    throw new Error('Stock and reorder point cannot be negative');
  }
  return currentStock <= reorderPoint;
}

export function calculateReplenishmentQuantity(currentStock: number, targetStock: number): number {
  if (currentStock < 0 || targetStock < 0) {
    throw new Error('Stock quantities cannot be negative');
  }
  if (currentStock >= targetStock) {
    return 0;
  }
  return targetStock - currentStock;
}

export function filterItemsNeedingReplenishment(items: WarehouseItem[], reorderThreshold: number): WarehouseItem[] {
  if (!items) {
    throw new Error('Items required');
  }
  if (reorderThreshold < 0) {
    throw new Error('Reorder threshold cannot be negative');
  }
  return items.filter(i => validateStockReplenishmentTrigger(i.quantity, reorderThreshold));
}
