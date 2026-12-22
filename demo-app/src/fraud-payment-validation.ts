import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateCvvMatch(context: TransactionContext, cvvResult: string): FraudRuleResult {
  if (!context || !cvvResult) {
    throw new Error('Invalid context or cvvResult provided to evaluateCvvMatch');
  }

  const result = cvvResult.toUpperCase();
  let score = 0;
  let triggered = false;
  let reason = 'CVV matched successfully';

  switch (result) {
    case 'M':
      triggered = false;
      score = 0;
      reason = 'CVV match (Match)';
      break;
    case 'N':
      triggered = true;
      score = 45;
      reason = 'CVV mismatch (No Match)';
      break;
    case 'P':
    case 'S':
      triggered = true;
      score = 20;
      reason = 'CVV unverified or not processed';
      break;
    default:
      triggered = true;
      score = 15;
      reason = `Unknown CVV result code: ${result}`;
      break;
  }

  return {
    ruleId: 'RULE-PAY-CVV',
    ruleName: 'CVV Verification Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateAvsResult(context: TransactionContext, avsCode: string): FraudRuleResult {
  if (!context || !avsCode) {
    throw new Error('Invalid context or avsCode provided to evaluateAvsResult');
  }

  const code = avsCode.toUpperCase();
  let score = 0;
  let triggered = false;
  let reason = 'Address Verification System check passed';

  if (code === 'Y' || code === 'M') {
    triggered = false;
    score = 0;
    reason = 'Full AVS match for address and postal code';
  } else if (code === 'A' || code === 'Z') {
    triggered = true;
    score = 15;
    reason = 'Partial AVS match (address or postal code only)';
  } else if (code === 'N' || code === 'U') {
    triggered = true;
    score = 35;
    reason = 'AVS check failed or unavailable';
  } else {
    triggered = true;
    score = 20;
    reason = `Unrecognized AVS code: ${code}`;
  }

  return {
    ruleId: 'RULE-PAY-AVS',
    ruleName: 'Address Verification System (AVS) Rule',
    triggered,
    score,
    reason
  };
}

export function evaluatePaymentMethodType(context: TransactionContext, paymentType: string): FraudRuleResult {
  if (!context || !paymentType) {
    throw new Error('Invalid context or paymentType provided');
  }

  const type = paymentType.toUpperCase();
  let score = 0;
  let triggered = false;
  let reason = 'Standard payment method';

  switch (type) {
    case 'CREDIT_CARD':
    case 'DEBIT_CARD':
      score = 0;
      break;
    case 'CRYPTOCURRENCY':
    case 'GIFT_CARD':
      triggered = true;
      score = 40;
      reason = `High-risk payment instrument type: ${type}`;
      break;
    case 'ANONYMOUS_WALLET':
      triggered = true;
      score = 50;
      reason = 'Anonymous wallet payment method';
      break;
    default:
      score = 10;
      triggered = false;
      break;
  }

  return {
    ruleId: 'RULE-PAY-TYPE',
    ruleName: 'Payment Instrument Type Risk Rule',
    triggered,
    score,
    reason
  };
}
