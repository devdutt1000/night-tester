import { CartItem, PromotionResult } from './promotions-types.js';

export function evaluateStackingExclusivityMatrix(existingResults: PromotionResult[], candidateResult: PromotionResult, matrix: Record<string, string[]>): PromotionResult[] {
  if (!existingResults || !candidateResult || !matrix) {
    throw new Error('Invalid exclusivity matrix parameters');
  }

  const restrictedList = matrix[candidateResult.promotionId] || [];
  const hasConflict = existingResults.some(r => restrictedList.includes(r.promotionId));

  if (hasConflict) {
    return existingResults;
  }

  return [...existingResults, candidateResult];
}

export function validateMatrixRuleExists(promotionId: string, matrix: Record<string, string[]>): boolean {
  if (!promotionId || !matrix) {
    throw new Error('Parameters required');
  }
  return matrix[promotionId] !== undefined;
}

export function filterMatrixCompatible(candidates: PromotionResult[], activeIds: string[], matrix: Record<string, string[]>): PromotionResult[] {
  if (!candidates || !activeIds || !matrix) {
    throw new Error('Invalid parameters');
  }

  return candidates.filter(c => {
    const restricted = matrix[c.promotionId] || [];
    const conflictsWithActive = activeIds.some(id => restricted.includes(id));
    return !conflictsWithActive;
  });
}
