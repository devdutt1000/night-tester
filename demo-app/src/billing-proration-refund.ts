export function calculateProrationRefundTier(
  daysRemaining: number,
  totalDays: number
): 'none' | 'partial' | 'full' {
  if (totalDays <= 0 || daysRemaining < 0 || daysRemaining > totalDays) {
    throw new Error('Invalid refund tier parameters');
  }
  const ratio = daysRemaining / totalDays;
  if (ratio >= 0.8) {
    return 'full';
  } else if (ratio >= 0.2) {
    return 'partial';
  }
  return 'none';
}

export function computeTieredRefundAmount(
  planPriceCents: number,
  tier: 'none' | 'partial' | 'full'
): number {
  if (planPriceCents < 0) {
    throw new Error('Plan price cannot be negative');
  }
  switch (tier) {
    case 'full':
      return planPriceCents;
    case 'partial':
      return Math.round(planPriceCents / 2);
    case 'none':
    default:
      return 0;
  }
}

export function formatRefundTierMessage(tier: string): string {
  return `Refund tier applied: ${tier}`;
}
