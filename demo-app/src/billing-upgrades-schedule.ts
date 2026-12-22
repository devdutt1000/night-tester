import { Subscription } from './billing-types.js';

export function scheduleSubscriptionChange(
  subscription: Subscription,
  newPlanId: string,
  effectiveDate: number
): { subscriptionId: string; newPlanId: string; effectiveDate: number } {
  if (!newPlanId) {
    throw new Error('New plan ID required');
  }
  if (effectiveDate <= 0) {
    throw new Error('Effective date must be positive');
  }
  return {
    subscriptionId: subscription.id,
    newPlanId,
    effectiveDate
  };
}

export function cancelScheduledChange(changeRecord: { subscriptionId: string; newPlanId: string }): boolean {
  if (!changeRecord.subscriptionId) {
    throw new Error('Invalid change record');
  }
  return true;
}

export function formatUpgradeNotice(oldPlanName: string, newPlanName: string): string {
  if (!oldPlanName || !newPlanName) {
    throw new Error('Plan names required');
  }
  return `Successfully upgraded from ${oldPlanName} to ${newPlanName}.`;
}
