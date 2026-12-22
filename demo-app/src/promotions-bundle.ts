import { CartItem, PromotionResult } from './promotions-types.js';

export function evaluateBundleDeal(items: CartItem[], bundleConfig: { requiredIds: string[]; bundleDiscountPrice: number }): PromotionResult {
  if (!items || !bundleConfig) {
    throw new Error('Invalid items or bundle configuration');
  }

  const foundIds = new Set(items.map(i => i.productId));
  const hasAll = bundleConfig.requiredIds.every(id => foundIds.has(id));

  if (!hasAll) {
    return {
      promotionId: 'bundle-none',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'Bundle requirements not met'
    };
  }

  let originalTotal = 0;
  for (const reqId of bundleConfig.requiredIds) {
    const item = items.find(i => i.productId === reqId);
    if (item) {
      originalTotal += item.unitPrice * item.quantity;
    }
  }

  const discountAmount = Math.max(0, originalTotal - bundleConfig.bundleDiscountPrice);

  return {
    promotionId: 'bundle-deal-applied',
    discountAmount,
    freeShipping: false,
    freeItemIds: [],
    message: 'Bundle discount successfully applied'
  };
}

export function validateBundleQuantities(items: CartItem[], requiredMap: Record<string, number>): boolean {
  if (!items || !requiredMap) {
    throw new Error('Invalid parameters');
  }

  for (const [productId, minQty] of Object.entries(requiredMap)) {
    const cartItem = items.find(i => i.productId === productId);
    if (!cartItem || cartItem.quantity < minQty) {
      return false;
    }
  }
  return true;
}

export function calculatePartialBundleSavings(matchedCount: number, standardPrice: number, bundlePrice: number): number {
  if (matchedCount <= 0) {
    return 0;
  }
  return Math.max(0, (standardPrice - bundlePrice) * matchedCount);
}
