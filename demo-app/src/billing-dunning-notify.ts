export function formatDunningNotification(
  attemptNumber: number,
  daysUntilSuspension: number
): string {
  if (attemptNumber < 1 || daysUntilSuspension < 0) {
    throw new Error('Invalid dunning notification parameters');
  }
  return `Payment attempt #${attemptNumber} failed. Your subscription will be suspended in ${daysUntilSuspension} days if payment is not updated.`;
}

export function validateCardUpdateData(last4: string, expMonth: number, expYear: number): boolean {
  if (!last4 || last4.length !== 4) {
    throw new Error('Last 4 digits must be exactly 4 characters');
  }
  if (expMonth < 1 || expMonth > 12) {
    throw new Error('Expiration month must be between 1 and 12');
  }
  if (expYear < 2024 || expYear > 2100) {
    throw new Error('Expiration year out of valid range');
  }
  return true;
}

export function getDunningEscalationLevel(failedAttempts: number): 'low' | 'medium' | 'high' | 'critical' {
  if (failedAttempts < 1) {
    throw new Error('Failed attempts must be at least 1');
  }
  if (failedAttempts === 1) return 'low';
  if (failedAttempts === 2) return 'medium';
  if (failedAttempts === 3) return 'high';
  return 'critical';
}
