export function calculateProrationDays(
  totalDaysInMonth: number,
  activeDays: number
): number {
  if (totalDaysInMonth <= 0 || activeDays < 0 || activeDays > totalDaysInMonth) {
    throw new Error('Invalid day count parameters');
  }
  return activeDays;
}

export function computeDailyRate(planPriceCents: number, daysInBillingPeriod: number): number {
  if (daysInBillingPeriod <= 0) {
    throw new Error('Days in billing period must be positive');
  }
  return Math.round(planPriceCents / daysInBillingPeriod);
}

export function formatProrationDetails(activeDays: number, totalDays: number): string {
  if (activeDays > totalDays) {
    throw new Error('Active days cannot exceed total days');
  }
  return `Active for ${activeDays} out of ${totalDays} days in period.`;
}
