import { CartItem, PromotionResult } from './promotions-types.js';

export function evaluateCombinationLimit(results: PromotionResult[], maxPromotionsAllowed: number): PromotionResult[] {
  if (!results || maxPromotionsAllowed < 0) {
    throw new Error('Invalid combination limit parameters');
  }

  if (results.length <= maxPromotionsAllowed) {
    return results;
  }

  const sorted = [...results].sort((a, b) => b.discountAmount - a.discountAmount);
  return sorted.slice(0, maxPromotionsAllowed);
}

export function validatePromotionLimit(currentCount: number, maxLimit: number): boolean {
  if (currentCount < 0 || maxLimit < 0) {
    throw new Error('Invalid counts');
  }
  return currentCount <= maxLimit;
}

export function calculateExcessPromotionsCount(currentCount: number, maxLimit: number): number {
  if (currentCount < 0 || maxLimit < 0) {
    throw new Error('Invalid counts');
  }
  return Math.max(0, currentCount - maxLimit);
}
