import { PromotionResult } from './promotions-types.js';

export function evaluateStackingRules(appliedResults: PromotionResult[], newResult: PromotionResult, allowMultiple: boolean): PromotionResult[] {
  if (!appliedResults || !newResult) {
    throw new Error('Invalid stacking parameters');
  }

  if (!allowMultiple && appliedResults.length > 0) {
    return appliedResults;
  }

  const exists = appliedResults.some(r => r.promotionId === newResult.promotionId);
  if (exists) {
    return appliedResults;
  }

  return [...appliedResults, newResult];
}

export function calculateTotalDiscount(results: PromotionResult[]): number {
  if (!results) {
    throw new Error('Results array required');
  }
  return results.reduce((sum, r) => sum + r.discountAmount, 0);
}

export function validateExclusivePromotion(appliedResults: PromotionResult[], isNewExclusive: boolean): boolean {
  if (!appliedResults) {
    throw new Error('Applied results required');
  }

  if (isNewExclusive && appliedResults.length > 0) {
    return false;
  }

  const hasExclusive = appliedResults.some(r => r.promotionId.includes('exclusive'));
  if (hasExclusive) {
    return false;
  }

  return true;
}
