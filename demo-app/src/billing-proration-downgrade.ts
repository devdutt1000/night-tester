import { Subscription, BillingPlan } from './billing-types.js';

export function simulateDowngradeProration(
  subscription: Subscription,
  currentPlan: BillingPlan,
  newPlan: BillingPlan,
  effectiveImmediately: boolean
): { applyNow: boolean; refundCents: number; scheduledPlanId: string } {
  if (currentPlan.priceCents <= newPlan.priceCents) {
    throw new Error('Not a downgrade');
  }
  if (effectiveImmediately) {
    return {
      applyNow: true,
      refundCents: Math.round((currentPlan.priceCents - newPlan.priceCents) / 2),
      scheduledPlanId: newPlan.id
    };
  } else {
    return {
      applyNow: false,
      refundCents: 0,
      scheduledPlanId: newPlan.id
    };
  }
}

export function adjustProrationForDiscounts(prorationCents: number, discountPercentage: number): number {
  if (discountPercentage < 0 || discountPercentage > 100) {
    throw new Error('Invalid discount percentage');
  }
  const discount = Math.round((prorationCents * discountPercentage) / 100);
  const result = prorationCents - discount;
  return result < 0 ? 0 : result;
}

export function formatProrationDescription(netCents: number): string {
  const absolute = Math.abs(netCents);
  const dollars = (absolute / 100).toFixed(2);
  if (netCents > 0) {
    return `Additional charge of $${dollars} due to plan change`;
  } else if (netCents < 0) {
    return `Credit of $${dollars} applied to account`;
  }
  return 'No charge difference for this plan change';
}
