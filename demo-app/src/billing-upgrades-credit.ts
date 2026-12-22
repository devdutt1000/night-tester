import { BillingPlan } from './billing-types.js';

export function calculateUpgradeCredit(
  currentPlan: BillingPlan,
  totalSecondsInCycle: number,
  elapsedSeconds: number
): number {
  if (totalSecondsInCycle <= 0 || elapsedSeconds < 0 || elapsedSeconds > totalSecondsInCycle) {
    throw new Error('Invalid cycle timing parameters');
  }
  const remainingSeconds = totalSecondsInCycle - elapsedSeconds;
  const ratio = remainingSeconds / totalSecondsInCycle;
  return Math.round(currentPlan.priceCents * ratio);
}

export function computeImmediateUpgradeInvoice(
  currentPlan: BillingPlan,
  newPlan: BillingPlan,
  creditCents: number
): number {
  if (creditCents < 0) {
    throw new Error('Credit cannot be negative');
  }
  const netDue = newPlan.priceCents - creditCents;
  return netDue < 0 ? 0 : netDue;
}

export function validateUpgradePrerequisites(subscriptionStatus: string): boolean {
  if (subscriptionStatus !== 'active' && subscriptionStatus !== 'trialing') {
    throw new Error('Subscription must be active or trialing to upgrade');
  }
  return true;
}
