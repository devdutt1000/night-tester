export function validatePlanIntervalTransition(
  oldInterval: 'monthly' | 'yearly',
  newInterval: 'monthly' | 'yearly'
): boolean {
  if (oldInterval === newInterval) {
    throw new Error('Old and new intervals must differ for interval transition');
  }
  return true;
}

export function computeIntervalConversionCredit(
  oldPriceCents: number,
  oldInterval: 'monthly' | 'yearly',
  newInterval: 'monthly' | 'yearly'
): number {
  validatePlanIntervalTransition(oldInterval, newInterval);
  if (oldPriceCents < 0) {
    throw new Error('Price cannot be negative');
  }
  if (oldInterval === 'yearly' && newInterval === 'monthly') {
    return Math.round(oldPriceCents / 12);
  }
  return oldPriceCents * 12;
}

export function formatIntervalTransitionSummary(oldInterval: string, newInterval: string): string {
  return `Transitioning subscription from ${oldInterval} to ${newInterval} billing interval.`;
}
