import { CartItem, PromotionResult } from './promotions-types.js';

export function evaluateFlashWindowGracePeriod(currentTimeString: string, flashEndTimeString: string, gracePeriodMinutes: number, baseResult: PromotionResult): PromotionResult {
  if (!currentTimeString || !flashEndTimeString || gracePeriodMinutes < 0 || !baseResult) {
    throw new Error('Invalid grace period parameters');
  }

  const current = Date.parse(currentTimeString);
  const end = Date.parse(flashEndTimeString);

  if (isNaN(current) || isNaN(end)) {
    throw new Error('Invalid date format');
  }

  const graceMs = gracePeriodMinutes * 60 * 1000;
  if (current > end && current <= end + graceMs) {
    return {
      ...baseResult,
      message: `${baseResult.message} (Grace Period Applied)`
    };
  }

  if (current > end + graceMs) {
    return {
      promotionId: 'flash-expired',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'Flash sale and grace period have expired'
    };
  }

  return baseResult;
}

export function validateGracePeriodActive(currentTimeString: string, endTimeString: string, graceMinutes: number): boolean {
  const current = Date.parse(currentTimeString);
  const end = Date.parse(endTimeString);
  if (isNaN(current) || isNaN(end)) {
    throw new Error('Invalid date format');
  }
  const graceMs = graceMinutes * 60 * 1000;
  return current > end && current <= end + graceMs;
}

export function calculateGracePeriodRemaining(currentTimeString: string, endTimeString: string, graceMinutes: number): number {
  const current = Date.parse(currentTimeString);
  const end = Date.parse(endTimeString);
  if (isNaN(current) || isNaN(end)) {
    throw new Error('Invalid date format');
  }
  const graceMs = graceMinutes * 60 * 1000;
  return Math.max(0, (end + graceMs) - current);
}
