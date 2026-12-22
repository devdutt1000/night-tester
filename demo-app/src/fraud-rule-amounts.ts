import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateHighAmountRule(context: TransactionContext): FraudRuleResult {
  if (!context || typeof context.amount !== 'number') {
    throw new Error('Invalid context or amount provided to evaluateHighAmountRule');
  }

  let triggered = false;
  let score = 0;
  let reason = '';

  if (context.amount > 10000) {
    triggered = true;
    score = 40;
    reason = 'Transaction amount exceeds 10,000 threshold';
  } else if (context.amount > 5000) {
    triggered = true;
    score = 25;
    reason = 'Transaction amount exceeds 5,000 threshold';
  } else {
    reason = 'Amount within normal range';
  }

  return {
    ruleId: 'RULE-HIGH-AMT',
    ruleName: 'High Transaction Amount Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateCurrencyRiskRule(context: TransactionContext): FraudRuleResult {
  if (!context || !context.currency) {
    throw new Error('Invalid context or currency provided to evaluateCurrencyRiskRule');
  }

  const highRiskCurrencies = ['XXX', 'YYY', 'ZZZ'];
  const currency = context.currency.toUpperCase();
  const isHighRisk = highRiskCurrencies.includes(currency);

  return {
    ruleId: 'RULE-CURR-RISK',
    ruleName: 'High Risk Currency Rule',
    triggered: isHighRisk,
    score: isHighRisk ? 30 : 0,
    reason: isHighRisk ? `Currency ${currency} is marked as high risk` : 'Currency is standard'
  };
}

export function evaluateMerchantRiskRule(context: TransactionContext): FraudRuleResult {
  if (!context || !context.merchantId) {
    throw new Error('Invalid context or merchantId provided to evaluateMerchantRiskRule');
  }

  let score = 0;
  let triggered = false;
  let reason = 'Merchant is in good standing';

  switch (context.merchantId) {
    case 'MERCH-HIGH-RISK-01':
      triggered = true;
      score = 35;
      reason = 'Merchant flagged for high historical chargeback rates';
      break;
    case 'MERCH-SUSPICIOUS-02':
      triggered = true;
      score = 20;
      reason = 'Merchant under active monitoring';
      break;
    default:
      if (context.merchantId.startsWith('TEST-')) {
        score = 0;
        reason = 'Test merchant account';
      }
      break;
  }

  return {
    ruleId: 'RULE-MERCH-RISK',
    ruleName: 'Merchant Risk Scoring Rule',
    triggered,
    score,
    reason
  };
}
