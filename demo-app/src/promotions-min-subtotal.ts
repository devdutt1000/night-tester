import { PromotionResult } from './promotions-types.js';

export function evaluateMinimumOrderSubtotal(subtotal: number, absoluteMinimum: number, result: PromotionResult): PromotionResult {
  if (subtotal < 0 || absoluteMinimum < 0 || !result) {
    throw new Error('Invalid minimum order subtotal parameters');
  }

  if (subtotal < absoluteMinimum) {
    return {
      promotionId: 'min-subtotal-failed',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'Cart subtotal does not meet absolute minimum required'
    };
  }

  return result;
}

export function validateMinimumRequirement(subtotal: number, minimum: number): boolean {
  if (subtotal < 0 || minimum < 0) {
    throw new Error('Invalid amounts');
  }
  return subtotal >= minimum;
}

export function calculateMinimumGap(subtotal: number, minimum: number): number {
  if (subtotal < 0 || minimum < 0) {
    throw new Error('Invalid amounts');
  }
  return Math.max(0, minimum - subtotal);
}
