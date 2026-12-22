import { Money } from './types.js';

export function calculatePercentageDiscount(subtotal: Money, percent: number): Money {
  if (percent < 0 || percent > 100) {
    throw new Error('Percent must be between 0 and 100');
  }
  const discountAmount = (subtotal.amount * percent) / 100;
  return {
    currency: subtotal.currency,
    amount: Math.round(discountAmount * 100) / 100
  };
}

export function calculateFixedDiscount(subtotal: Money, discount: Money): Money {
  if (discount.currency !== subtotal.currency) {
    throw new Error('Currency mismatch for discount');
  }
  if (discount.amount < 0) {
    throw new Error('Discount amount cannot be negative');
  }
  const finalAmount = Math.max(0, subtotal.amount - discount.amount);
  return {
    currency: subtotal.currency,
    amount: Math.round(finalAmount * 100) / 100
  };
}

export function combineDiscounts(subtotal: Money, percent: number, fixed: Money): Money {
  const afterPercent = calculatePercentageDiscount(subtotal, percent);
  const afterFixed = calculateFixedDiscount(afterPercent, fixed);
  return afterFixed;
}

export function isDiscountApplicable(subtotal: Money, minOrderAmount?: Money): boolean {
  if (!minOrderAmount) {
    return true;
  }
  if (subtotal.currency !== minOrderAmount.currency) {
    throw new Error('Currency mismatch between subtotal and minimum order amount');
  }
  return subtotal.amount >= minOrderAmount.amount;
}
