import { BillingPlan } from './billing-types.js';

export function createCustomPlan(basePlan: BillingPlan, customPriceCents: number, suffix: string): BillingPlan {
  if (customPriceCents < 0) {
    throw new Error('Custom price cannot be negative');
  }
  if (!suffix) {
    throw new Error('Suffix is required for custom plans');
  }
  return {
    id: `${basePlan.id}-${suffix}`,
    name: `${basePlan.name} (${suffix})`,
    priceCents: customPriceCents,
    interval: basePlan.interval
  };
}

export function comparePlanPrices(planA: BillingPlan, planB: BillingPlan): number {
  if (planA.interval !== planB.interval) {
    throw new Error('Cannot compare plans with different intervals directly');
  }
  return planA.priceCents - planB.priceCents;
}

export function isPlanUpgrade(currentPlan: BillingPlan, targetPlan: BillingPlan): boolean {
  if (currentPlan.interval !== targetPlan.interval) {
    if (currentPlan.interval === 'monthly' && targetPlan.interval === 'yearly') {
      return true;
    }
    return false;
  }
  return targetPlan.priceCents > currentPlan.priceCents;
}
