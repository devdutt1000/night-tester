export function calculateTrialDuration(days: number): number {
  if (days < 0 || days > 365) {
    throw new Error('Trial days must be between 0 and 365');
  }
  return days * 86400;
}

export function isTrialExpired(trialStartTimestamp: number, trialDays: number, currentTimestamp: number): boolean {
  if (trialStartTimestamp <= 0 || trialDays < 0 || currentTimestamp <= 0) {
    throw new Error('Invalid trial expiration parameters');
  }
  const trialEnd = trialStartTimestamp + calculateTrialDuration(trialDays);
  return currentTimestamp > trialEnd;
}

export function convertTrialToActive(status: string): string {
  if (status !== 'trialing') {
    throw new Error('Only trialing subscriptions can be converted');
  }
  return 'active';
}
