import { CartItem, PromotionResult } from './promotions-types.js';

export function evaluateMultiBuyDiscount(items: CartItem[], targetCategoryId: string, requiredQty: number, discountPercent: number): PromotionResult {
  if (!items || !targetCategoryId || requiredQty <= 0 || discountPercent < 0) {
    throw new Error('Invalid multi-buy parameters');
  }

  let matchingQty = 0;
  let matchingSpend = 0;

  for (const item of items) {
    if (item.categoryId === targetCategoryId) {
      matchingQty += item.quantity;
      matchingSpend += item.unitPrice * item.quantity;
    }
  }

  if (matchingQty < requiredQty) {
    return {
      promotionId: 'multibuy-none',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'Multi-buy quantity requirement not met'
    };
  }

  const discountAmount = (matchingSpend * discountPercent) / 100;

  return {
    promotionId: 'multibuy-applied',
    discountAmount,
    freeShipping: false,
    freeItemIds: [],
    message: `Multi-buy discount of ${discountPercent}% applied`
  };
}

export function validateMultiBuyQuantity(currentQty: number, requiredQty: number): boolean {
  if (currentQty < 0 || requiredQty <= 0) {
    throw new Error('Invalid quantities');
  }
  return currentQty >= requiredQty;
}

export function calculateMultiBuySavings(spend: number, discountPercent: number): number {
  if (spend < 0 || discountPercent < 0) {
    throw new Error('Invalid spend or percent');
  }
  return (spend * discountPercent) / 100;
}
