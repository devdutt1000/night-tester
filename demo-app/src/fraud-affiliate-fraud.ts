import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateAffiliateCodeRisk(context: TransactionContext, affiliateId: string): FraudRuleResult {
  if (!context || !affiliateId) {
    throw new Error('Invalid context or affiliateId provided');
  }

  let triggered = false;
  let score = 0;
  let reason = 'Affiliate code is standard';

  if (affiliateId.startsWith('SUSP-') || affiliateId === 'AFF-FLAGGED-01') {
    triggered = true;
    score = 35;
    reason = `Affiliate ID ${affiliateId} flagged for suspicious referral traffic`;
  }

  return {
    ruleId: 'RULE-AFF-RISK',
    ruleName: 'Affiliate Traffic Risk Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateSelfReferralCheck(context: TransactionContext, affiliateUserId: string): FraudRuleResult {
  if (!context || !affiliateUserId) {
    throw new Error('Invalid parameters provided');
  }

  const isSelf = context.userId === affiliateUserId;
  let score = 0;
  let reason = 'No self-referral detected';

  if (isSelf) {
    score = 50;
    reason = 'User is attempting to earn commission/bonus via self-referral';
  }

  return {
    ruleId: 'RULE-AFF-SELF',
    ruleName: 'Self-Referral Detection Rule',
    triggered: isSelf,
    score,
    reason
  };
}

export function evaluateAffiliateVelocity(context: TransactionContext, referralCountToday: number): FraudRuleResult {
  if (!context || referralCountToday < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = referralCountToday > 20;
  let score = 0;
  let reason = 'Referral velocity normal';

  if (triggered) {
    score = 40;
    reason = `Abnormal referral velocity: ${referralCountToday} referrals today`;
  }

  return {
    ruleId: 'RULE-AFF-VEL',
    ruleName: 'Affiliate Referral Velocity Rule',
    triggered,
    score,
    reason
  };
}
