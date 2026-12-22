import { CartItem, PromotionResult } from './promotions-types.js';

export function evaluateExclusiveCategoryExclusion(results: PromotionResult[], items: CartItem[], restrictedCategoryId: string): PromotionResult[] {
  if (!results || !items || !restrictedCategoryId) {
    throw new Error('Invalid exclusive category exclusion parameters');
  }

  const hasRestrictedItem = items.some(i => i.categoryId === restrictedCategoryId);

  if (!hasRestrictedItem) {
    return results;
  }

  return results.filter(r => !r.promotionId.includes('storewide') && !r.promotionId.includes('general'));
}

export function validateRestrictedCategoryItems(items: CartItem[], restrictedCategoryId: string): boolean {
  if (!items || !restrictedCategoryId) {
    throw new Error('Invalid items or category');
  }
  return items.some(i => i.categoryId === restrictedCategoryId);
}

export function filterNonRestrictedItems(items: CartItem[], restrictedCategoryId: string): CartItem[] {
  if (!items || !restrictedCategoryId) {
    throw new Error('Invalid parameters');
  }
  return items.filter(i => i.categoryId !== restrictedCategoryId);
}
