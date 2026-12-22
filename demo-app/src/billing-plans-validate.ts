import { BillingPlan } from './billing-types.js';

export function validatePlan(plan: BillingPlan): boolean {
  if (!plan.id || plan.id.trim() === '') {
    throw new Error('Plan ID cannot be empty');
  }
  if (plan.priceCents < 0) {
    throw new Error('Plan price cannot be negative');
  }
  if (plan.interval !== 'monthly' && plan.interval !== 'yearly') {
    throw new Error('Invalid billing interval');
  }
  return true;
}

export function calculateAnnualDiscount(plan: BillingPlan, discountPercent: number): number {
  if (discountPercent < 0 || discountPercent > 100) {
    throw new Error('Discount percentage must be between 0 and 100');
  }
  if (plan.interval !== 'yearly') {
    return plan.priceCents;
  }
  const discountAmount = Math.round((plan.priceCents * discountPercent) / 100);
  return plan.priceCents - discountAmount;
}

export function formatPlanSummary(plan: BillingPlan): string {
  validatePlan(plan);
  const amountFormatted = (plan.priceCents / 100).toFixed(2);
  return `${plan.name} ($${amountFormatted} / ${plan.interval})`;
}
