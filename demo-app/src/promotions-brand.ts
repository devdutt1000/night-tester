import { CartItem, PromotionResult } from './promotions-types.js';

export function evaluateBrandDiscount(items: CartItem[], targetBrand: string, discountPercent: number): PromotionResult {
  if (!items || !targetBrand || discountPercent < 0) {
    throw new Error('Invalid brand discount parameters');
  }

  let brandSubtotal = 0;
  for (const item of items) {
    if (item.attributes['brand']?.toLowerCase() === targetBrand.toLowerCase()) {
      brandSubtotal += item.unitPrice * item.quantity;
    }
  }

  if (brandSubtotal <= 0) {
    return {
      promotionId: 'brand-none',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'No items match target brand'
    };
  }

  const discountAmount = (brandSubtotal * discountPercent) / 100;

  return {
    promotionId: `brand-${targetBrand.toLowerCase()}`,
    discountAmount,
    freeShipping: false,
    freeItemIds: [],
    message: `Brand discount of ${discountPercent}% applied for ${targetBrand}`
  };
}

export function filterItemsByBrand(items: CartItem[], brand: string): CartItem[] {
  if (!items || !brand) {
    throw new Error('Items and brand required');
  }
  return items.filter(i => i.attributes['brand']?.toLowerCase() === brand.toLowerCase());
}

export function calculateBrandSubtotal(items: CartItem[], brand: string): number {
  if (!items || !brand) {
    throw new Error('Invalid parameters');
  }
  return items
    .filter(i => i.attributes['brand']?.toLowerCase() === brand.toLowerCase())
    .reduce((sum, i) => sum + (i.unitPrice * i.quantity), 0);
}
