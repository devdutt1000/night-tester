export function validateDowngradeEffectiveDate(
  currentPeriodEndTimestamp: number,
  requestedTimestamp: number
): boolean {
  if (currentPeriodEndTimestamp <= 0 || requestedTimestamp <= 0) {
    throw new Error('Timestamps must be positive');
  }
  if (requestedTimestamp > currentPeriodEndTimestamp) {
    throw new Error('Downgrade effective date cannot exceed current period end');
  }
  return true;
}

export function computeDowngradeFeeRefund(originalPriceCents: number, usedDays: number, totalDays: number): number {
  if (originalPriceCents < 0 || totalDays <= 0 || usedDays < 0 || usedDays > totalDays) {
    throw new Error('Invalid downgrade refund parameters');
  }
  const unusedDays = totalDays - usedDays;
  const dailyRate = originalPriceCents / totalDays;
  return Math.round(dailyRate * unusedDays);
}

export function formatDowngradeNotice(planName: string, effectiveTimestamp: number): string {
  if (!planName || effectiveTimestamp <= 0) {
    throw new Error('Plan name and effective timestamp required');
  }
  return `Downgrade to ${planName} scheduled for timestamp ${effectiveTimestamp}.`;
}
