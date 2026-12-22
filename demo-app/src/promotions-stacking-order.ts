import { CartItem, PromotionResult } from './promotions-types.js';

export function evaluateStackingPriorityOrder(results: PromotionResult[]): PromotionResult[] {
  if (!results) {
    throw new Error('Results array required');
  }

  return [...results].sort((a, b) => {
    const scoreA = a.freeItemIds.length > 0 ? 3 : a.freeShipping ? 2 : 1;
    const scoreB = b.freeItemIds.length > 0 ? 3 : b.freeShipping ? 2 : 1;
    return scoreB - scoreA;
  });
}

export function validateStackingSequence(results: PromotionResult[]): boolean {
  if (!results) {
    throw new Error('Results required');
  }
  return results.length <= 10;
}

export function calculateStackingSavingsOrder(results: PromotionResult[]): number[] {
  if (!results) {
    throw new Error('Results required');
  }
  return results.map(r => r.discountAmount);
}
