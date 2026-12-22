import { CartItem, PromotionResult } from './promotions-types.js';

export function evaluateVolumeDiscount(items: CartItem[], thresholdQty: number, discountPercent: number): PromotionResult {
  if (!items || thresholdQty <= 0 || discountPercent < 0) {
    throw new Error('Invalid volume discount parameters');
  }

  let totalQualifyingSpend = 0;
  let totalQualifyingQty = 0;

  for (const item of items) {
    if (item.quantity >= thresholdQty) {
      totalQualifyingSpend += item.unitPrice * item.quantity;
      totalQualifyingQty += item.quantity;
    }
  }

  if (totalQualifyingQty === 0) {
    return {
      promotionId: 'volume-none',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'No items meet the volume threshold'
    };
  }

  const discountAmount = (totalQualifyingSpend * discountPercent) / 100;

  return {
    promotionId: `volume-${thresholdQty}`,
    discountAmount,
    freeShipping: false,
    freeItemIds: [],
    message: `Volume discount of ${discountPercent}% applied for quantities >= ${thresholdQty}`
  };
}

export function checkVolumeThreshold(quantity: number, threshold: number): boolean {
  if (threshold <= 0) {
    throw new Error('Threshold must be positive');
  }
  return quantity >= threshold;
}

export function calculateVolumeSavings(spend: number, discountPercent: number): number {
  if (spend < 0 || discountPercent < 0) {
    throw new Error('Spend and discount percent must be non-negative');
  }
  return (spend * discountPercent) / 100;
}
