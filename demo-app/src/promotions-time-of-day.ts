import { PromotionResult } from './promotions-types.js';

export function evaluateTimeOfDayBonus(currentTimeString: string, happyHourStart: string, happyHourEnd: string, bonusDiscount: number): PromotionResult {
  if (!currentTimeString || !happyHourStart || !happyHourEnd || bonusDiscount < 0) {
    throw new Error('Invalid time of day parameters');
  }

  const current = Date.parse(currentTimeString);
  const start = Date.parse(happyHourStart);
  const end = Date.parse(happyHourEnd);

  if (isNaN(current) || isNaN(start) || isNaN(end)) {
    throw new Error('Invalid date format');
  }

  if (current >= start && current <= end) {
    return {
      promotionId: 'happy-hour-bonus',
      discountAmount: bonusDiscount,
      freeShipping: false,
      freeItemIds: [],
      message: 'Happy hour time of day bonus applied'
    };
  }

  return {
    promotionId: 'happy-hour-none',
    discountAmount: 0,
    freeShipping: false,
    freeItemIds: [],
    message: 'Outside happy hour window'
  };
}

export function validateTimeRange(start: string, end: string): boolean {
  const s = Date.parse(start);
  const e = Date.parse(end);
  if (isNaN(s) || isNaN(e)) {
    throw new Error('Invalid date format');
  }
  return s < e;
}

export function calculateTimeRemainingInWindow(currentTimeString: string, endTimeString: string): number {
  const current = Date.parse(currentTimeString);
  const end = Date.parse(endTimeString);
  if (isNaN(current) || isNaN(end)) {
    throw new Error('Invalid date format');
  }
  return Math.max(0, end - current);
}
