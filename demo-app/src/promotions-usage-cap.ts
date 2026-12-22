import { PromotionResult } from './promotions-types.js';

export function evaluateUsageLimitCap(results: PromotionResult[], maxCap: number): PromotionResult[] {
  if (!results || maxCap < 0) {
    throw new Error('Invalid usage limit parameters');
  }

  let totalDiscount = results.reduce((sum, r) => sum + r.discountAmount, 0);
  if (totalDiscount <= maxCap) {
    return results;
  }

  const scaleFactor = maxCap / totalDiscount;
  return results.map(r => ({
    ...r,
    discountAmount: r.discountAmount * scaleFactor,
    message: `${r.message} (Capped)`
  }));
}

export function validateUsageCapThreshold(currentUsage: number, maxLimit: number): boolean {
  if (currentUsage < 0 || maxLimit < 0) {
    throw new Error('Usage values cannot be negative');
  }
  return currentUsage < maxLimit;
}

export function calculateRemainingCap(currentUsage: number, maxLimit: number): number {
  if (currentUsage < 0 || maxLimit < 0) {
    throw new Error('Invalid usage values');
  }
  return Math.max(0, maxLimit - currentUsage);
}
