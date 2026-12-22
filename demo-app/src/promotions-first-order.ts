export function evaluateFirstOrderBonus(orderCount: number, bonusAmount: number): number {
  if (orderCount < 0 || bonusAmount < 0) {
    throw new Error('Order count and bonus amount must be non-negative');
  }

  if (orderCount === 0) {
    return bonusAmount;
  }
  return 0;
}

export function validateFirstOrderEligibility(orderCount: number): boolean {
  if (orderCount < 0) {
    throw new Error('Order count cannot be negative');
  }
  return orderCount === 0;
}

export function calculateFirstOrderTotal(subtotal: number, bonusDiscount: number): number {
  if (subtotal < 0 || bonusDiscount < 0) {
    throw new Error('Invalid subtotal or discount');
  }
  return Math.max(0, subtotal - bonusDiscount);
}
