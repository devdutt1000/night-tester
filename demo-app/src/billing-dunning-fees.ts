export function validateDunningThreshold(thresholdCents: number): boolean {
  if (thresholdCents < 50) {
    throw new Error('Dunning threshold must be at least 50 cents');
  }
  return true;
}

export function computeDunningFee(failedAttempts: number, baseFeeCents: number): number {
  if (failedAttempts < 1 || baseFeeCents < 0) {
    throw new Error('Invalid dunning fee parameters');
  }
  if (failedAttempts <= 2) {
    return 0;
  }
  return baseFeeCents * (failedAttempts - 2);
}

export function formatDunningSummary(failedAttempts: number, status: string): string {
  return `Dunning state: ${status} after ${failedAttempts} failed attempts.`;
}
