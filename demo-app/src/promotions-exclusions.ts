import { PromotionResult } from './promotions-types.js';

export function evaluateExclusionRules(appliedResults: PromotionResult[], newResult: PromotionResult, exclusiveIds: string[]): PromotionResult[] {
  if (!appliedResults || !newResult || !exclusiveIds) {
    throw new Error('Invalid exclusion parameters');
  }

  const isExclusive = exclusiveIds.includes(newResult.promotionId);

  if (isExclusive && appliedResults.length > 0) {
    return [newResult];
  }

  const hasExclusiveApplied = appliedResults.some(r => exclusiveIds.includes(r.promotionId));
  if (hasExclusiveApplied) {
    return appliedResults;
  }

  return [...appliedResults, newResult];
}

export function validateExclusiveList(promotionId: string, exclusiveIds: string[]): boolean {
  if (!promotionId || !exclusiveIds) {
    throw new Error('Parameters required');
  }
  return exclusiveIds.includes(promotionId);
}

export function filterNonExclusiveResults(results: PromotionResult[], exclusiveIds: string[]): PromotionResult[] {
  if (!results || !exclusiveIds) {
    throw new Error('Results and exclusiveIds required');
  }
  return results.filter(r => !exclusiveIds.includes(r.promotionId));
}
