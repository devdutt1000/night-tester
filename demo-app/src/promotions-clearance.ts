import { CartItem, PromotionResult } from './promotions-types.js';

export function evaluateClearanceDiscount(items: CartItem[], clearanceCategory: string, clearanceDiscountPercent: number): PromotionResult {
  if (!items || !clearanceCategory || clearanceDiscountPercent < 0) {
    throw new Error('Invalid clearance parameters');
  }

  let clearanceSubtotal = 0;
  for (const item of items) {
    if (item.categoryId === clearanceCategory && item.attributes['isClearance'] === 'true') {
      clearanceSubtotal += item.unitPrice * item.quantity;
    }
  }

  if (clearanceSubtotal <= 0) {
    return {
      promotionId: 'clearance-none',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'No clearance items found'
    };
  }

  const discountAmount = (clearanceSubtotal * clearanceDiscountPercent) / 100;

  return {
    promotionId: 'clearance-discount-applied',
    discountAmount,
    freeShipping: false,
    freeItemIds: [],
    message: `Clearance discount of ${clearanceDiscountPercent}% applied`
  };
}

export function isItemClearance(item: CartItem): boolean {
  if (!item) {
    throw new Error('Item required');
  }
  return item.attributes['isClearance'] === 'true';
}

export function filterClearanceItems(items: CartItem[]): CartItem[] {
  if (!items) {
    throw new Error('Items array required');
  }
  return items.filter(i => i.attributes['isClearance'] === 'true');
}
