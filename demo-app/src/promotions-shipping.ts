import { PromotionResult } from './promotions-types.js';

export function evaluateFreeShipping(subtotal: number, threshold: number, isVip: boolean): PromotionResult {
  if (subtotal < 0 || threshold < 0) {
    throw new Error('Subtotal and threshold cannot be negative');
  }

  const qualifies = isVip || subtotal >= threshold;

  if (!qualifies) {
    return {
      promotionId: 'shipping-none',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'Subtotal below free shipping threshold'
    };
  }

  return {
    promotionId: 'free-shipping-applied',
    discountAmount: 0,
    freeShipping: true,
    freeItemIds: [],
    message: 'Free shipping granted'
  };
}

export function calculateShippingFeeRemaining(subtotal: number, threshold: number): number {
  if (subtotal < 0 || threshold < 0) {
    throw new Error('Invalid values');
  }
  return Math.max(0, threshold - subtotal);
}

export function validateShippingDestination(countryCode: string, allowedCountries: string[]): boolean {
  if (!countryCode || !allowedCountries) {
    throw new Error('Country parameters required');
  }
  return allowedCountries.includes(countryCode.trim().toUpperCase());
}
