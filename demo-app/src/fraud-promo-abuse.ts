import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluatePromoAbuseFrequency(context: TransactionContext, promoUsageCount: number): FraudRuleResult {
  if (!context || promoUsageCount < 0) {
    throw new Error('Invalid context or promoUsageCount provided');
  }

  let triggered = false;
  let score = 0;
  let reason = '';

  if (promoUsageCount > 3) {
    triggered = true;
    score = 30;
    reason = `Excessive promotional discount usage by user: ${promoUsageCount} times`;
  } else {
    reason = 'Promo usage within normal limits';
  }

  return {
    ruleId: 'RULE-PROMO-FREQ',
    ruleName: 'Promotional Code Abuse Frequency Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateNewUserPromoRestriction(context: TransactionContext, isNewUser: boolean, usedNewUserPromo: boolean): FraudRuleResult {
  if (!context || typeof isNewUser !== 'boolean' || typeof usedNewUserPromo !== 'boolean') {
    throw new Error('Invalid parameters provided to evaluateNewUserPromoRestriction');
  }

  let triggered = false;
  let score = 0;
  let reason = 'Promo eligibility valid';

  if (!isNewUser && usedNewUserPromo) {
    triggered = true;
    score = 35;
    reason = 'Existing user attempted to use new-user-only promotional code';
  }

  return {
    ruleId: 'RULE-PROMO-RESTRICT',
    ruleName: 'New User Promo Restriction Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateHighDiscountRatio(context: TransactionContext, discountAmount: number): FraudRuleResult {
  if (!context || discountAmount < 0) {
    throw new Error('Invalid context or discountAmount provided');
  }

  const ratio = context.amount > 0 ? discountAmount / (context.amount + discountAmount) : 0;
  const isHigh = ratio > 0.8;

  let score = 0;
  let reason = 'Discount ratio normal';

  if (isHigh) {
    score = 25;
    reason = `Unusually high discount ratio: ${(ratio * 100).toFixed(1)}% of order value`;
  }

  return {
    ruleId: 'RULE-PROMO-RATIO',
    ruleName: 'High Discount Ratio Rule',
    triggered: isHigh,
    score,
    reason
  };
}
