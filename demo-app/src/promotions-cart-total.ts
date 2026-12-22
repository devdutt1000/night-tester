import { CartItem, PromotionResult } from './promotions-types.js';

export function evaluateCartTotalRules(items: CartItem[], threshold: number, fixedDiscount: number): PromotionResult {
  if (!items || threshold < 0 || fixedDiscount < 0) {
    throw new Error('Invalid cart total parameters');
  }

  let subtotal = 0;
  for (const item of items) {
    subtotal += item.unitPrice * item.quantity;
  }

  if (subtotal < threshold) {
    return {
      promotionId: 'cart-total-none',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'Cart total below threshold'
    };
  }

  return {
    promotionId: 'cart-total-applied',
    discountAmount: fixedDiscount,
    freeShipping: false,
    freeItemIds: [],
    message: `Cart total discount of ${fixedDiscount} applied`
  };
}

export function calculateCartSubtotal(items: CartItem[]): number {
  if (!items) {
    throw new Error('Items array required');
  }
  let total = 0;
  for (const item of items) {
    total += item.unitPrice * item.quantity;
  }
  return total;
}

export function validateCartItemCount(items: CartItem[], maxItems: number): boolean {
  if (!items || maxItems <= 0) {
    throw new Error('Invalid parameters');
  }
  let totalQty = 0;
  for (const item of items) {
    totalQty += item.quantity;
  }
  return totalQty <= maxItems;
}
