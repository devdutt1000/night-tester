import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateRefundFrequency(context: TransactionContext, refundCount: number): FraudRuleResult {
  if (!context || refundCount < 0) {
    throw new Error('Invalid context or refundCount provided');
  }

  let triggered = false;
  let score = 0;
  let reason = '';

  if (refundCount >= 3) {
    triggered = true;
    score = 50;
    reason = `High refund frequency for user: ${refundCount} previous refunds`;
  } else if (refundCount > 0) {
    triggered = true;
    score = 20;
    reason = `User has prior refunds: ${refundCount}`;
  } else {
    reason = 'No prior refunds';
  }

  return {
    ruleId: 'RULE-REF-FREQ',
    ruleName: 'Refund Frequency Risk Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateRefundAmountRatio(context: TransactionContext, totalRefundedAmount: number): FraudRuleResult {
  if (!context || totalRefundedAmount < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = totalRefundedAmount > 1000;
  let score = 0;
  let reason = 'Refund volume normal';

  if (triggered) {
    score = 40;
    reason = `Large cumulative refund volume: ${totalRefundedAmount}`;
  }

  return {
    ruleId: 'RULE-REF-VOLUME',
    ruleName: 'Refund Volume Risk Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateImmediateRefundAttempt(context: TransactionContext, daysSinceFirstPurchase: number): FraudRuleResult {
  if (!context || daysSinceFirstPurchase < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = daysSinceFirstPurchase === 0;
  let score = 0;
  let reason = 'Purchase history established';

  if (triggered) {
    score = 30;
    reason = 'Refund requested on the same day as account creation/first purchase';
  }

  return {
    ruleId: 'RULE-REF-IMMEDIATE',
    ruleName: 'Immediate Refund Request Rule',
    triggered,
    score,
    reason
  };
}
