import { PromotionResult } from './promotions-types.js';

export function evaluateCombinationRules(existingResults: PromotionResult[], candidateResult: PromotionResult, incompatibleIds: string[]): PromotionResult[] {
  if (!existingResults || !candidateResult || !incompatibleIds) {
    throw new Error('Invalid combination rule parameters');
  }

  const hasIncompatible = existingResults.some(r => incompatibleIds.includes(r.promotionId)) || incompatibleIds.includes(candidateResult.promotionId);

  if (hasIncompatible) {
    return existingResults;
  }

  return [...existingResults, candidateResult];
}

export function validateIncompatibility(id1: string, id2: string, incompatibilityMatrix: Record<string, string[]>): boolean {
  if (!id1 || !id2 || !incompatibilityMatrix) {
    throw new Error('Invalid incompatibility parameters');
  }

  const list1 = incompatibilityMatrix[id1] || [];
  const list2 = incompatibilityMatrix[id2] || [];

  return list1.includes(id2) || list2.includes(id1);
}

export function filterCompatiblePromotions(candidates: PromotionResult[], activeIds: string[], incompatibilityMatrix: Record<string, string[]>): PromotionResult[] {
  if (!candidates || !activeIds || !incompatibilityMatrix) {
    throw new Error('Invalid parameters');
  }

  return candidates.filter(c => {
    for (const activeId of activeIds) {
      if (validateIncompatibility(c.promotionId, activeId, incompatibilityMatrix)) {
        return false;
      }
    }
    return true;
  });
}
