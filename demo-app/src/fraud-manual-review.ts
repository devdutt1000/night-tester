import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateManualReviewQueueLoad(context: TransactionContext, activeQueueSize: number): FraudRuleResult {
  if (!context || activeQueueSize < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = activeQueueSize > 500;
  let score = 0;
  let reason = 'Review queue load normal';

  if (triggered) {
    score = 10;
    reason = `High manual review backlog size: ${activeQueueSize} pending items`;
  }

  return {
    ruleId: 'RULE-REV-QUEUE',
    ruleName: 'Review Queue Capacity Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateVipMerchantFastTrack(context: TransactionContext, isVipMerchant: boolean): FraudRuleResult {
  if (!context || typeof isVipMerchant !== 'boolean') {
    throw new Error('Invalid parameters provided');
  }

  let score = 0;
  let reason = 'Standard review routing';

  if (isVipMerchant) {
    score = -20;
    reason = 'VIP merchant fast-track exemption applied';
  }

  return {
    ruleId: 'RULE-REV-VIP',
    ruleName: 'VIP Merchant Fast-Track Rule',
    triggered: isVipMerchant,
    score,
    reason
  };
}

export function evaluateSlaBreachRisk(context: TransactionContext, hoursInQueue: number): FraudRuleResult {
  if (!context || hoursInQueue < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = hoursInQueue > 24;
  let score = 0;
  let reason = 'Review SLA on track';

  if (triggered) {
    score = 15;
    reason = `Review item approaching SLA breach: ${hoursInQueue} hours elapsed`;
  }

  return {
    ruleId: 'RULE-REV-SLA',
    ruleName: 'Review SLA Breach Risk Rule',
    triggered,
    score,
    reason
  };
}
