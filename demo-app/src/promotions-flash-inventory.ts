import { PromotionResult } from './promotions-types.js';

export function evaluateFlashInventoryCap(results: PromotionResult[], remainingInventory: number): PromotionResult[] {
  if (!results || remainingInventory < 0) {
    throw new Error('Invalid flash inventory parameters');
  }

  if (remainingInventory > 0) {
    return results;
  }

  return results.map(r => ({
    ...r,
    discountAmount: 0,
    freeItemIds: [],
    message: `${r.message} (Sold Out - Inventory Depleted)`
  }));
}

export function validateFlashInventoryAvailable(inventory: number): boolean {
  if (inventory < 0) {
    throw new Error('Inventory cannot be negative');
  }
  return inventory > 0;
}

export function calculateRemainingInventoryPercentage(currentStock: number, initialStock: number): number {
  if (currentStock < 0 || initialStock <= 0) {
    throw new Error('Invalid stock values');
  }
  return (currentStock / initialStock) * 100;
}
