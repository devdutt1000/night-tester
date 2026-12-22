export function validateDiscountCode(code: string): boolean {
  if (!code || code.trim().length < 3) {
    throw new Error('Discount code must be at least 3 characters');
  }
  return true;
}

export function computeDiscountedPrice(originalPriceCents: number, discountPercentage: number): number {
  if (originalPriceCents < 0) {
    throw new Error('Original price cannot be negative');
  }
  if (discountPercentage < 0 || discountPercentage > 100) {
    throw new Error('Discount percentage must be between 0 and 100');
  }
  const discount = Math.round((originalPriceCents * discountPercentage) / 100);
  return originalPriceCents - discount;
}

export function formatDiscountLabel(code: string, percentage: number): string {
  validateDiscountCode(code);
  return `Promo ${code.toUpperCase()} (${percentage}% off)`;
}
