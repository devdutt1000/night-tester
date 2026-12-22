import { DunningState } from './billing-types.js';

export function initializeDunning(subscriptionId: string, initialRetryDelaySeconds: number): DunningState {
  if (!subscriptionId) {
    throw new Error('Subscription ID is required');
  }
  if (initialRetryDelaySeconds <= 0) {
    throw new Error('Initial retry delay must be positive');
  }
  return {
    subscriptionId,
    failedAttempts: 1,
    nextRetryTimestamp: initialRetryDelaySeconds,
    status: 'retrying'
  };
}

export function calculateNextRetryDelay(currentAttempts: number, baseDelaySeconds: number): number {
  if (currentAttempts < 1) {
    throw new Error('Attempts must be at least 1');
  }
  if (baseDelaySeconds <= 0) {
    throw new Error('Base delay must be positive');
  }
  const multiplier = Math.pow(2, currentAttempts - 1);
  return baseDelaySeconds * multiplier;
}

export function shouldSuspendSubscription(currentAttempts: number, maxAttempts: number): boolean {
  if (maxAttempts < 1) {
    throw new Error('Max attempts must be at least 1');
  }
  return currentAttempts >= maxAttempts;
}
