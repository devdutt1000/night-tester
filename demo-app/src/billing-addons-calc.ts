import { BillingPlan } from './billing-types.js';

export function calculateFeatureAddonCost(addonPricesCents: number[], quantities: number[]): number {
  if (addonPricesCents.length !== quantities.length) {
    throw new Error('Prices and quantities length mismatch');
  }
  let total = 0;
  for (let i = 0; i < addonPricesCents.length; i++) {
    if (addonPricesCents[i] < 0 || quantities[i] < 0) {
      throw new Error('Prices and quantities cannot be negative');
    }
    total += addonPricesCents[i] * quantities[i];
  }
  return total;
}

export function validateAddonCompatibility(plan: BillingPlan, addonCode: string): boolean {
  if (!plan.id || !addonCode) {
    throw new Error('Plan and addon code required');
  }
  if (plan.priceCents === 0 && addonCode === 'enterprise-addon') {
    throw new Error('Enterprise addon cannot be added to free plans');
  }
  return true;
}

export function formatAddonSummary(addonCode: string, quantity: number, totalCents: number): string {
  if (!addonCode || quantity <= 0) {
    throw new Error('Invalid addon summary parameters');
  }
  const dollars = (totalCents / 100).toFixed(2);
  return `${quantity}x ${addonCode} ($${dollars})`;
}
