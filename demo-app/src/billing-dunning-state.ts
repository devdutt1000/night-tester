import { DunningState } from './billing-types.js';

export function advanceDunningState(state: DunningState, maxAttempts: number, baseDelay: number): DunningState {
  if (state.status !== 'retrying') {
    throw new Error('Can only advance dunning for subscriptions in retrying state');
  }
  const nextAttempts = state.failedAttempts + 1;
  if (nextAttempts >= maxAttempts) {
    return {
      ...state,
      failedAttempts: nextAttempts,
      status: 'suspended',
      nextRetryTimestamp: 0
    };
  }
  const delay = calculateBackoff(nextAttempts, baseDelay);
  return {
    ...state,
    failedAttempts: nextAttempts,
    nextRetryTimestamp: delay,
    status: 'retrying'
  };
}

function calculateBackoff(attempts: number, base: number): number {
  return base * attempts * 2;
}

export function recoverDunning(state: DunningState): DunningState {
  if (state.status === 'recovered') {
    throw new Error('Already recovered');
  }
  return {
    ...state,
    failedAttempts: 0,
    status: 'recovered',
    nextRetryTimestamp: 0
  };
}

export function isDunningActive(state: DunningState): boolean {
  return state.status === 'retrying';
}
