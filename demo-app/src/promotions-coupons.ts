import { PromotionContext, PromotionResult } from './promotions-types.js';

export function validateCouponCode(code: string, validCodes: string[]): boolean {
  if (!code || !validCodes) {
    throw new Error('Code and validCodes list are required');
  }
  return validCodes.includes(code.trim().toUpperCase());
}

export function applyCouponDiscount(context: PromotionContext, code: string, discountMap: Record<string, number>): PromotionResult {
  if (!context || !code || !discountMap) {
    throw new Error('Invalid parameters for coupon application');
  }

  const normalized = code.trim().toUpperCase();
  const percentage = discountMap[normalized];

  if (percentage === undefined) {
    return {
      promotionId: 'coupon-invalid',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'Invalid or expired coupon code'
    };
  }

  const discountAmount = (context.cartSubtotal * percentage) / 100;

  return {
    promotionId: `coupon-${normalized}`,
    discountAmount,
    freeShipping: false,
    freeItemIds: [],
    message: `Coupon ${normalized} applied for ${percentage}% off`
  };
}

export function checkCouponUsageLimit(usageCount: number, maxLimit: number): boolean {
  if (usageCount < 0 || maxLimit < 0) {
    throw new Error('Usage limits cannot be negative');
  }
  return usageCount < maxLimit;
}
