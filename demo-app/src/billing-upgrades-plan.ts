import { Subscription, BillingPlan } from './billing-types.js';

export function upgradeSubscription(
  subscription: Subscription,
  newPlan: BillingPlan,
  timestamp: number
): Subscription {
  if (subscription.status === 'canceled') {
    throw new Error('Cannot upgrade a canceled subscription');
  }
  if (!newPlan.id) {
    throw new Error('New plan ID is required');
  }
  return {
    ...subscription,
    planId: newPlan.id,
    currentPeriodStart: timestamp
  };
}

export function downgradeSubscription(
  subscription: Subscription,
  targetPlan: BillingPlan,
  effectiveAtTimestamp: number
): { subscription: Subscription; scheduledFor: number } {
  if (subscription.status === 'canceled') {
    throw new Error('Cannot downgrade a canceled subscription');
  }
  return {
    subscription: {
      ...subscription
    },
    scheduledFor: effectiveAtTimestamp
  };
}

export function validatePlanTransition(currentPlan: BillingPlan, targetPlan: BillingPlan): boolean {
  if (currentPlan.id === targetPlan.id) {
    throw new Error('Current plan and target plan cannot be the same');
  }
  return true;
}
