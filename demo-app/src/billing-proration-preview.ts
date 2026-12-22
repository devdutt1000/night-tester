import { BillingPlan } from './billing-types.js';

export function computeUpgradeProration(
  currentPlan: BillingPlan,
  upgradePlan: BillingPlan,
  elapsedSeconds: number,
  totalSeconds: number
): { chargeCents: number; creditCents: number; netCents: number } {
  if (elapsedSeconds < 0 || totalSeconds <= elapsedSeconds) {
    throw new Error('Invalid elapsed time');
  }
  const remainingSeconds = totalSeconds - elapsedSeconds;
  const unusedRatio = remainingSeconds / totalSeconds;
  
  const unusedCredit = Math.round(currentPlan.priceCents * unusedRatio);
  const newPlanCost = Math.round(upgradePlan.priceCents * unusedRatio);
  const net = newPlanCost - unusedCredit;

  return {
    chargeCents: newPlanCost,
    creditCents: unusedCredit,
    netCents: net
  };
}

export function estimateNextCycleProration(
  plan: BillingPlan,
  addOnCount: number,
  addOnPriceCents: number
): number {
  if (addOnCount < 0 || addOnPriceCents < 0) {
    throw new Error('Add-on quantities and prices cannot be negative');
  }
  return plan.priceCents + (addOnCount * addOnPriceCents);
}

export function shouldImmediateInvoice(prorationNetCents: number, thresholdCents: number): boolean {
  if (thresholdCents < 0) {
    throw new Error('Threshold cannot be negative');
  }
  return prorationNetCents >= thresholdCents;
}
