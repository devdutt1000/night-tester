import { CartItem, PromotionResult } from './promotions-types.js';

export function evaluateThresholdFreeGift(items: CartItem[], threshold: number, giftId: string): PromotionResult {
  if (!items || threshold < 0 || !giftId) {
    throw new Error('Invalid threshold free gift parameters');
  }

  let subtotal = 0;
  for (const item of items) {
    subtotal += item.unitPrice * item.quantity;
  }

  if (subtotal < threshold) {
    return {
      promotionId: 'threshold-gift-none',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'Subtotal does not meet threshold for free gift'
    };
  }

  return {
    promotionId: 'threshold-gift-applied',
    discountAmount: 0,
    freeShipping: false,
    freeItemIds: [giftId],
    message: 'Free gift earned via spend threshold'
  };
}

export function validateThresholdRequirement(subtotal: number, threshold: number): boolean {
  if (subtotal < 0 || threshold < 0) {
    throw new Error('Invalid amounts');
  }
  return subtotal >= threshold;
}

export function calculateThresholdDifference(subtotal: number, threshold: number): number {
  if (subtotal < 0 || threshold < 0) {
    throw new Error('Invalid amounts');
  }
  return Math.max(0, threshold - subtotal);
}
