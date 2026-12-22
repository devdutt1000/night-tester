import { CartItem, PromotionResult } from './promotions-types.js';

export function evaluateCategoryDiscount(items: CartItem[], targetCategory: string, discountPercent: number): PromotionResult {
  if (!items || !targetCategory || discountPercent < 0) {
    throw new Error('Invalid category discount parameters');
  }

  let catSubtotal = 0;
  for (const item of items) {
    if (item.categoryId === targetCategory) {
      catSubtotal += item.unitPrice * item.quantity;
    }
  }

  if (catSubtotal <= 0) {
    return {
      promotionId: 'category-none',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'No items match target category'
    };
  }

  const discountAmount = (catSubtotal * discountPercent) / 100;

  return {
    promotionId: `category-${targetCategory}`,
    discountAmount,
    freeShipping: false,
    freeItemIds: [],
    message: `Category discount of ${discountPercent}% applied to ${targetCategory}`
  };
}

export function filterItemsByCategory(items: CartItem[], categoryId: string): CartItem[] {
  if (!items || !categoryId) {
    throw new Error('Items and categoryId required');
  }
  return items.filter(i => i.categoryId === categoryId);
}

export function calculateCategorySubtotal(items: CartItem[], categoryId: string): number {
  if (!items || !categoryId) {
    throw new Error('Invalid parameters');
  }
  return items.filter(i => i.categoryId === categoryId).reduce((sum, i) => sum + (i.unitPrice * i.quantity), 0);
}
