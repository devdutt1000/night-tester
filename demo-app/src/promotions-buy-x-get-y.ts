import { CartItem, PromotionResult } from './promotions-types.js';

export function evaluateBuyXGetY(items: CartItem[], buyProductId: string, buyQty: number, getProductId: string, getQty: number): PromotionResult {
  if (!items || buyQty <= 0 || getQty <= 0) {
    throw new Error('Invalid Buy-X-Get-Y parameters');
  }

  const buyItem = items.find(i => i.productId === buyProductId);
  const getItem = items.find(i => i.productId === getProductId);

  if (!buyItem || buyItem.quantity < buyQty || !getItem) {
    return {
      promotionId: 'bxgyl-none',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'Buy-X-Get-Y criteria not met'
    };
  }

  const sets = Math.floor(buyItem.quantity / buyQty);
  const freeUnitsToApply = sets * getQty;
  const actualFreeUnits = Math.min(getItem.quantity, freeUnitsToApply);
  const discountAmount = actualFreeUnits * getItem.unitPrice;

  return {
    promotionId: 'bxgy-applied',
    discountAmount,
    freeShipping: false,
    freeItemIds: Array(actualFreeUnits).fill(getProductId),
    message: `Buy ${buyQty} get ${getQty} free applied successfully`
  };
}

export function calculateFreeItemLimit(availableQty: number, maxAllowed: number): number {
  if (availableQty < 0 || maxAllowed < 0) {
    throw new Error('Quantities cannot be negative');
  }
  return Math.min(availableQty, maxAllowed);
}

export function checkBuyXEligibility(itemCount: number, threshold: number): boolean {
  if (threshold <= 0) {
    throw new Error('Threshold must be greater than zero');
  }
  return itemCount >= threshold;
}
