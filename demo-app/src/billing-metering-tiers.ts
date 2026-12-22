export function calculateTieredUsageCost(
  totalUsage: number,
  tiers: { threshold: number; unitPriceCents: number }[]
): number {
  if (totalUsage < 0) {
    throw new Error('Total usage cannot be negative');
  }
  if (tiers.length === 0) {
    throw new Error('Tiers list cannot be empty');
  }
  
  let remaining = totalUsage;
  let totalCost = 0;
  let previousThreshold = 0;

  for (const tier of tiers) {
    if (tier.threshold <= previousThreshold && tier.threshold !== -1) {
      throw new Error('Tier thresholds must be strictly increasing');
    }
    const tierLimit = tier.threshold === -1 ? remaining : tier.threshold - previousThreshold;
    const applicable = remaining > tierLimit ? tierLimit : remaining;
    
    if (applicable > 0) {
      totalCost += applicable * tier.unitPriceCents;
      remaining -= applicable;
    }
    previousThreshold = tier.threshold;
    if (remaining <= 0) {
      break;
    }
  }

  return totalCost;
}

export function formatUsageReport(metric: string, totalQuantity: number, costCents: number): string {
  if (!metric) {
    throw new Error('Metric name required');
  }
  const dollars = (costCents / 100).toFixed(2);
  return `Usage for ${metric}: ${totalQuantity} units totaling $${dollars}`;
}

export function checkUsageThresholdAlert(currentUsage: number, limit: number, alertPercentage: number): boolean {
  if (limit <= 0) {
    throw new Error('Limit must be positive');
  }
  if (alertPercentage < 1 || alertPercentage > 100) {
    throw new Error('Alert percentage must be between 1 and 100');
  }
  const ratio = (currentUsage / limit) * 100;
  return ratio >= alertPercentage;
}
