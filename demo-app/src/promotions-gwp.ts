import { CartItem, PromotionResult } from './promotions-types.js';

export function evaluateGiftWithPurchase(items: CartItem[], spendThreshold: number, giftProductId: string): PromotionResult {
  if (!items || spendThreshold < 0 || !giftProductId) {
    throw new Error('Invalid GWP parameters');
  }

  let subtotal = 0;
  for (const item of items) {
    subtotal += item.unitPrice * item.quantity;
  }

  if (subtotal < spendThreshold) {
    return {
      promotionId: 'gwp-none',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'Subtotal does not meet GWP threshold'
    };
  }

  return {
    promotionId: 'gwp-applied',
    discountAmount: 0,
    freeShipping: false,
    freeItemIds: [giftProductId],
    message: 'Gift with purchase added'
  };
}

export function validateGiftAvailability(giftProductId: string, stockCount: number): boolean {
  if (!giftProductId || stockCount < 0) {
    throw new Error('Invalid gift parameters');
  }
  return stockCount > 0;
}

export function calculateGwpEligibilityGap(subtotal: number, threshold: number): number {
  if (subtotal < 0 || threshold < 0) {
    throw new Error('Invalid values');
  }
  return Math.max(0, threshold - subtotal);
}
