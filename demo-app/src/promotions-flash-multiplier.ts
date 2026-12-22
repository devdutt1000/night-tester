import { CartItem, PromotionResult } from './promotions-types.js';

export function evaluateFlashFlashSaleMultiplier(results: PromotionResult[], items: CartItem[], multiplier: number): PromotionResult[] {
  if (!results || !items || multiplier <= 0) {
    throw new Error('Invalid flash multiplier parameters');
  }

  return results.map(r => ({
    ...r,
    discountAmount: r.discountAmount * multiplier,
    message: `${r.message} (Flash Multiplier x${multiplier})`
  }));
}

export function validateMultiplierValue(multiplier: number): boolean {
  if (multiplier <= 0) {
    throw new Error('Multiplier must be positive');
  }
  return multiplier >= 1.0 && multiplier <= 5.0;
}

export function calculateMultipliedDiscount(discount: number, multiplier: number): number {
  if (discount < 0 || multiplier <= 0) {
    throw new Error('Invalid discount or multiplier');
  }
  return discount * multiplier;
}
