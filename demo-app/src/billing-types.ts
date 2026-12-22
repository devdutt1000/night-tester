export interface BillingPlan {
  id: string;
  name: string;
  priceCents: number;
  interval: 'monthly' | 'yearly';
}

export interface Subscription {
  id: string;
  customerId: string;
  planId: string;
  status: 'active' | 'canceled' | 'past_due' | 'trialing';
  currentPeriodStart: number;
  currentPeriodEnd: number;
}

export interface Invoice {
  id: string;
  subscriptionId: string;
  amountDueCents: number;
  amountPaidCents: number;
  status: 'draft' | 'open' | 'paid' | 'void' | 'uncollectible';
  dueDate: number;
}

export interface UsageRecord {
  id: string;
  subscriptionId: string;
  metric: string;
  quantity: number;
  timestamp: number;
}

export interface DunningState {
  subscriptionId: string;
  failedAttempts: number;
  nextRetryTimestamp: number;
  status: 'retrying' | 'suspended' | 'recovered';
}
