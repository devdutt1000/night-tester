import { PromotionResult } from './promotions-types.js';

export function evaluateSeasonalPromotion(todayString: string, seasonStart: string, seasonEnd: string, seasonalDiscountPercent: number, subtotal: number): PromotionResult {
  if (!todayString || !seasonStart || !seasonEnd || seasonalDiscountPercent < 0 || subtotal < 0) {
    throw new Error('Invalid seasonal promotion parameters');
  }

  const today = Date.parse(todayString);
  const start = Date.parse(seasonStart);
  const end = Date.parse(seasonEnd);

  if (isNaN(today) || isNaN(start) || isNaN(end)) {
    throw new Error('Invalid date format');
  }

  if (today < start || today > end) {
    return {
      promotionId: 'seasonal-none',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'Outside seasonal promotion window'
    };
  }

  const discountAmount = (subtotal * seasonalDiscountPercent) / 100;

  return {
    promotionId: 'seasonal-applied',
    discountAmount,
    freeShipping: true,
    freeItemIds: [],
    message: `Seasonal promotion discount of ${seasonalDiscountPercent}% applied`
  };
}

export function validateSeasonDates(start: string, end: string): boolean {
  const s = Date.parse(start);
  const e = Date.parse(end);
  if (isNaN(s) || isNaN(e)) {
    throw new Error('Invalid date format');
  }
  return s <= e;
}

export function calculateSeasonalSavings(subtotal: number, percent: number): number {
  if (subtotal < 0 || percent < 0) {
    throw new Error('Invalid subtotal or percent');
  }
  return (subtotal * percent) / 100;
}
