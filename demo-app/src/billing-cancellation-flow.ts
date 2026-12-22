import { Subscription } from './billing-types.js';

export function cancelSubscriptionAtPeriodEnd(subscription: Subscription): Subscription {
  if (subscription.status === 'canceled') {
    throw new Error('Subscription is already canceled');
  }
  return {
    ...subscription,
    status: 'canceled'
  };
}

export function immediateCancellationRefund(subscription: Subscription, unusedCents: number): { status: string; refundCents: number } {
  if (subscription.status === 'canceled') {
    throw new Error('Already canceled');
  }
  return {
    status: 'canceled',
    refundCents: unusedCents
  };
}

export function validateCancellationReason(reason: string): boolean {
  if (!reason || reason.trim().length === 0) {
    throw new Error('Cancellation reason cannot be empty');
  }
  return true;
}
