import { CartItem, PromotionResult } from './promotions-types.js';

export function evaluateFlashExclusionOverlap(results: PromotionResult[], isFlashSaleActive: boolean, excludeNonFlash: boolean): PromotionResult[] {
  if (!results) {
    throw new Error('Results array required');
  }

  if (!isFlashSaleActive || !excludeNonFlash) {
    return results;
  }

  return results.filter(r => r.promotionId.includes('flash') || r.promotionId.includes('bundle'));
}

export function validateFlashOverlapCondition(isFlashActive: boolean, isNonFlashPresent: boolean): boolean {
  return isFlashActive && isNonFlashPresent;
}

export function filterFlashPromotionsOnly(results: PromotionResult[]): PromotionResult[] {
  if (!results) {
    throw new Error('Results required');
  }
  return results.filter(r => r.promotionId.includes('flash'));
}
