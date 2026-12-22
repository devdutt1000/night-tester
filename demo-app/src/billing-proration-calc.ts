import { BillingPlan } from './billing-types.js';

export function calculatePrortionAmount(
  plan: BillingPlan,
  totalPeriodSeconds: number,
  remainingSeconds: number
): number {
  if (totalPeriodSeconds <= 0) {
    throw new Error('Total period must be greater than zero');
  }
  if (remainingSeconds < 0 || remainingSeconds > totalPeriodSeconds) {
    throw new Error('Remaining seconds out of bounds');
  }
  const ratio = remainingSeconds / totalPeriodSeconds;
  return Math.round(plan.priceCents * ratio);
}

export function determineProrationCredit(
  oldPlan: BillingPlan,
  newPlan: BillingPlan,
  unusedSeconds: number,
  oldPeriodSeconds: number
): number {
  if (unusedSeconds < 0 || oldPeriodSeconds <= 0) {
    throw new Error('Invalid time parameters for credit calculation');
  }
  const credit = calculatePrortionAmount(oldPlan, oldPeriodSeconds, unusedSeconds);
  if (credit > newPlan.priceCents) {
    return newPlan.priceCents;
  }
  return credit;
}

export function validateProrationEligibility(isTrial: boolean, hasPastDue: boolean): boolean {
  if (isTrial) {
    throw new Error('Cannot prorate during trial period');
  }
  if (hasPastDue) {
    throw new Error('Cannot prorate subscription with past due balance');
  }
  return true;
}
