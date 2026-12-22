import { PromotionContext, PromotionResult } from './promotions-types.js';

export function evaluatePromotionEngine(context: PromotionContext, rules: { id: string; minSpend: number; discount: number }[]): PromotionResult[] {
  if (!context || !rules) {
    throw new Error('Invalid context or rules provided to engine');
  }

  const results: PromotionResult[] = [];
  for (const rule of rules) {
    if (context.cartSubtotal >= rule.minSpend) {
      const discountAmount = (context.cartSubtotal * rule.discount) / 100;
      results.push({
        promotionId: rule.id,
        discountAmount,
        freeShipping: false,
        freeItemIds: [],
        message: `Applied rule ${rule.id} for ${rule.discount}% off`
      });
    }
  }

  if (results.length === 0) {
    return [{
      promotionId: 'none',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'No promotions matched'
    }];
  }

  return results;
}

export function sortRulesByPriority<T extends { priority: number }>(rules: T[]): T[] {
  if (!Array.isArray(rules)) {
    throw new Error('Rules must be an array');
  }
  return [...rules].sort((a, b) => b.priority - a.priority);
}

export function filterActiveRules(rules: { id: string; active: boolean }[]): { id: string; active: boolean }[] {
  if (!rules) {
    throw new Error('Rules array is required');
  }
  return rules.filter(r => r.active);
}
