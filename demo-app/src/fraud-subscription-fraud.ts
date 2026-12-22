import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateSubscriptionTrialAbuse(context: TransactionContext, trialCountToday: number): FraudRuleResult {
  if (!context || trialCountToday < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = trialCountToday > 2;
  let score = 0;
  let reason = 'Trial subscription velocity normal';

  if (triggered) {
    score = 40;
    reason = `Multiple trial subscription attempts from source: ${trialCountToday}`;
  }

  return {
    ruleId: 'RULE-SUB-TRIAL',
    ruleName: 'Subscription Trial Abuse Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateImmediateUpgradeRisk(context: TransactionContext, minutesSinceSignup: number): FraudRuleResult {
  if (!context || minutesSinceSignup < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = minutesSinceSignup < 5;
  let score = 0;
  let reason = 'Subscription timing normal';

  if (triggered) {
    score = 30;
    reason = `Immediate tier upgrade within ${minutesSinceSignup} minutes of signup`;
  }

  return {
    ruleId: 'RULE-SUB-UPGRADE',
    ruleName: 'Immediate Subscription Upgrade Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateRecurringBillingFailureRate(context: TransactionContext, pastFailures: number): FraudRuleResult {
  if (!context || pastFailures < 0) {
    throw new Error('Invalid parameters provided');
  }

  let triggered = false;
  let score = 0;
  let reason = '';

  if (pastFailures >= 3) {
    triggered = true;
    score = 45;
    reason = `Multiple past recurring billing failures: ${pastFailures}`;
  } else {
    reason = 'Billing history clean';
  }

  return {
    ruleId: 'RULE-SUB-FAIL',
    ruleName: 'Recurring Billing Failure Rule',
    triggered,
    score,
    reason
  };
}
