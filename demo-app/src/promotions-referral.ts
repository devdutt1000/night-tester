import { PromotionResult } from './promotions-types.js';

export function evaluateReferralReward(isReferralValid: boolean, referrerBonus: number): PromotionResult {
  if (referrerBonus < 0) {
    throw new Error('Referrer bonus cannot be negative');
  }

  if (!isReferralValid) {
    return {
      promotionId: 'referral-none',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'Referral is not valid'
    };
  }

  return {
    promotionId: 'referral-bonus-applied',
    discountAmount: referrerBonus,
    freeShipping: false,
    freeItemIds: [],
    message: 'Referral reward successfully applied'
  };
}

export function validateReferralCodeFormat(code: string): boolean {
  if (!code) {
    return false;
  }
  const trimmed = code.trim();
  return trimmed.length >= 6 && /^[A-Z0-9]+$/.test(trimmed);
}

export function calculateRefereeDiscount(basePrice: number, referralDiscountPercent: number): number {
  if (basePrice < 0 || referralDiscountPercent < 0) {
    throw new Error('Invalid price or discount percentage');
  }
  return (basePrice * referralDiscountPercent) / 100;
}
