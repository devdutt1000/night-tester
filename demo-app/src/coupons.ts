import { Coupon, Money } from './types.js';

export function validateCouponCode(coupon: Coupon, subtotal: Money): { valid: boolean; reason?: string } {
  if (!coupon) {
    return { valid: false, reason: 'Coupon does not exist' };
  }
  if (!coupon.active) {
    return { valid: false, reason: 'Coupon is inactive' };
  }
  if (coupon.minOrderAmount) {
    if (subtotal.currency !== coupon.minOrderAmount.currency) {
      throw new Error('Currency mismatch on coupon minimum order');
    }
    if (subtotal.amount < coupon.minOrderAmount.amount) {
      return { valid: false, reason: 'Subtotal is below minimum order amount for this coupon' };
    }
  }
  return { valid: true };
}

export function computeCouponDiscount(coupon: Coupon, subtotal: Money): Money {
  const validation = validateCouponCode(coupon, subtotal);
  if (!validation.valid) {
    throw new Error(`Invalid coupon: ${validation.reason}`);
  }

  if (coupon.discountPercent !== undefined) {
    const amt = (subtotal.amount * coupon.discountPercent) / 100;
    return { currency: subtotal.currency, amount: Math.round(amt * 100) / 100 };
  }

  if (coupon.discountAmount !== undefined) {
    if (coupon.discountAmount.currency !== subtotal.currency) {
      throw new Error('Coupon discount currency mismatch');
    }
    const amt = Math.min(subtotal.amount, coupon.discountAmount.amount);
    return { currency: subtotal.currency, amount: Math.round(amt * 100) / 100 };
  }

  return { currency: subtotal.currency, amount: 0 };
}

export function parseCouponCodeString(codeStr: string): string {
  if (!codeStr || typeof codeStr !== 'string') {
    throw new Error('Invalid coupon code input');
  }
  const cleaned = codeStr.trim().toUpperCase();
  if (cleaned.length < 3) {
    throw new Error('Coupon code is too short');
  }
  return cleaned;
}

export function getAvailableCouponsSummary(coupons: ReadonlyArray<Coupon>): number {
  if (!coupons) {
    throw new Error('Coupons array required');
  }
  return coupons.filter(c => c.active).length;
}
