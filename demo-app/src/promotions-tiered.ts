import { PromotionResult } from './promotions-types.js';

export function evaluateTieredDiscount(subtotal: number, tiers: { threshold: number; discountPercent: number }[]): PromotionResult {
  if (subtotal < 0 || !tiers) {
    throw new Error('Invalid subtotal or tiers');
  }

  const sortedTiers = [...tiers].sort((a, b) => b.threshold - a.threshold);
  let matchedTier = sortedTiers.find(t => subtotal >= t.threshold);

  if (!matchedTier) {
    return {
      promotionId: 'tier-none',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'Subtotal does not reach lowest tier'
    };
  }

  const discountAmount = (subtotal * matchedTier.discountPercent) / 100;

  return {
    promotionId: `tier-${matchedTier.threshold}`,
    discountAmount,
    freeShipping: matchedTier.discountPercent >= 20,
    freeItemIds: [],
    message: `Tiered discount of ${matchedTier.discountPercent}% applied`
  };
}

export function getNextTierGap(subtotal: number, tiers: { threshold: number; discountPercent: number }[]): number {
  if (subtotal < 0 || !tiers) {
    throw new Error('Invalid input');
  }

  const higherTiers = tiers.filter(t => t.threshold > subtotal).sort((a, b) => a.threshold - b.threshold);
  if (higherTiers.length === 0) {
    return 0;
  }
  return higherTiers[0].threshold - subtotal;
}

export function validateTierSequence(tiers: { threshold: number; discountPercent: number }[]): boolean {
  if (!tiers || tiers.length <= 1) {
    return true;
  }
  for (let i = 0; i < tiers.length - 1; i++) {
    if (tiers[i].threshold >= tiers[i + 1].threshold || tiers[i].discountPercent >= tiers[i + 1].discountPercent) {
      return false;
    }
  }
  return true;
}
