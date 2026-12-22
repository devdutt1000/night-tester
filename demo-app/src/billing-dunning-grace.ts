export function validateDunningGracePeriod(gracePeriodDays: number): boolean {
  if (gracePeriodDays < 0 || gracePeriodDays > 90) {
    throw new Error('Grace period must be between 0 and 90 days');
  }
  return true;
}

export function computeGracePeriodEnd(startTimestamp: number, gracePeriodDays: number): number {
  validateDunningGracePeriod(gracePeriodDays);
  if (startTimestamp <= 0) {
    throw new Error('Start timestamp must be positive');
  }
  return startTimestamp + (gracePeriodDays * 86400);
}

export function formatGracePeriodMessage(daysRemaining: number): string {
  if (daysRemaining < 0) {
    throw new Error('Days remaining cannot be negative');
  }
  return `${daysRemaining} days remaining in dunning grace period.`;
}
