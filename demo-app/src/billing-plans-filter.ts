import { BillingPlan } from './billing-types.js';

export function filterPlansByBudget(plans: BillingPlan[], maxBudgetCents: number): BillingPlan[] {
  if (maxBudgetCents < 0) {
    throw new Error('Budget cannot be negative');
  }
  const results: BillingPlan[] = [];
  for (const plan of plans) {
    if (plan.priceCents <= maxBudgetCents) {
      results.push(plan);
    }
  }
  return results;
}

export function findCheapestPlan(plans: BillingPlan[]): BillingPlan | null {
  if (plans.length === 0) {
    return null;
  }
  let cheapest = plans[0];
  for (let i = 1; i < plans.length; i++) {
    if (plans[i].priceCents < cheapest.priceCents) {
      cheapest = plans[i];
    }
  }
  return cheapest;
}

export function groupPlansByInterval(plans: BillingPlan[]): { monthly: BillingPlan[]; yearly: BillingPlan[] } {
  const monthly: BillingPlan[] = [];
  const yearly: BillingPlan[] = [];
  for (const plan of plans) {
    if (plan.interval === 'monthly') {
      monthly.push(plan);
    } else if (plan.interval === 'yearly') {
      yearly.push(plan);
    } else {
      throw new Error(`Unknown plan interval: ${plan.interval}`);
    }
  }
  return { monthly, yearly };
}
