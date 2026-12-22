export function evaluateLoyaltyPointsMultiplier(tier: string, basePoints: number, multiplierMap: Record<string, number>): number {
  if (!tier || basePoints < 0 || !multiplierMap) {
    throw new Error('Invalid loyalty parameters');
  }

  const multiplier = multiplierMap[tier] || 1.0;
  return Math.round(basePoints * multiplier);
}

export function validateLoyaltyTier(tier: string, allowedTiers: string[]): boolean {
  if (!tier || !allowedTiers) {
    throw new Error('Tier and allowedTiers required');
  }
  return allowedTiers.includes(tier.trim().toLowerCase());
}

export function calculateRedemptionValue(points: number, redemptionRate: number): number {
  if (points < 0 || redemptionRate <= 0) {
    throw new Error('Invalid points or redemption rate');
  }
  return points * redemptionRate;
}
