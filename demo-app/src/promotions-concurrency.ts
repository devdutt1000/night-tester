import { PromotionResult } from './promotions-types.js';

export function evaluateFlashSaleConcurrency(activeFlashSalesCount: number, maxConcurrent: number, result: PromotionResult): PromotionResult {
  if (activeFlashSalesCount < 0 || maxConcurrent < 0 || !result) {
    throw new Error('Invalid concurrency parameters');
  }

  if (activeFlashSalesCount >= maxConcurrent) {
    return {
      promotionId: 'flash-concurrency-exceeded',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'Maximum concurrent flash sales reached'
    };
  }

  return result;
}

export function validateConcurrencyLimit(currentCount: number, limit: number): boolean {
  if (currentCount < 0 || limit <= 0) {
    throw new Error('Invalid concurrency values');
  }
  return currentCount < limit;
}

export function calculateConcurrencyAvailability(currentCount: number, limit: number): number {
  if (currentCount < 0 || limit < 0) {
    throw new Error('Invalid concurrency values');
  }
  return Math.max(0, limit - currentCount);
}
