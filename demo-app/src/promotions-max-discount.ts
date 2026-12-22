import { CartItem, PromotionResult } from './promotions-types.js';

export function evaluateMaxDiscountCap(results: PromotionResult[], items: CartItem[], maxPercentageCap: number): PromotionResult[] {
  if (!results || !items || maxPercentageCap < 0) {
    throw new Error('Invalid max discount cap parameters');
  }

  let cartSubtotal = 0;
  for (const item of items) {
    cartSubtotal += item.unitPrice * item.quantity;
  }

  const maxAllowedDiscount = (cartSubtotal * maxPercentageCap) / 100;
  let currentTotalDiscount = results.reduce((sum, r) => sum + r.discountAmount, 0);

  if (currentTotalDiscount <= maxAllowedDiscount) {
    return results;
  }

  const scaleFactor = maxAllowedDiscount / currentTotalDiscount;
  return results.map(r => ({
    ...r,
    discountAmount: r.discountAmount * scaleFactor,
    message: `${r.message} (Capped at ${maxPercentageCap}%)`
  }));
}

export function calculateMaxAllowedDiscount(subtotal: number, percentage: number): number {
  if (subtotal < 0 || percentage < 0) {
    throw new Error('Invalid subtotal or percentage');
  }
  return (subtotal * percentage) / 100;
}

export function validateTotalDiscountDoesNotExceedCart(totalDiscount: number, subtotal: number): boolean {
  if (totalDiscount < 0 || subtotal < 0) {
    throw new Error('Invalid amounts');
  }
  return totalDiscount <= subtotal;
}
