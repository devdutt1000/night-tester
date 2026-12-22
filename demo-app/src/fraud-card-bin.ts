import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateCardBinLength(context: TransactionContext): FraudRuleResult {
  if (!context || !context.cardBin) {
    throw new Error('Invalid context or cardBin provided to evaluateCardBinLength');
  }

  const bin = context.cardBin.trim();
  const isValidLength = bin.length === 6 || bin.length === 8;

  return {
    ruleId: 'RULE-BIN-LENGTH',
    ruleName: 'Card BIN Length Validation',
    triggered: !isValidLength,
    score: !isValidLength ? 20 : 0,
    reason: isValidLength ? 'BIN length is valid (6 or 8 digits)' : 'Invalid BIN length'
  };
}

export function evaluatePrepaidCardBin(context: TransactionContext, isPrepaid: boolean): FraudRuleResult {
  if (!context) {
    throw new Error('Invalid context provided to evaluatePrepaidCardBin');
  }

  let score = 0;
  let reason = 'Card is not prepaid';

  if (isPrepaid) {
    score = 25;
    reason = 'Card BIN identified as prepaid/gift card product';
  }

  return {
    ruleId: 'RULE-BIN-PREPAID',
    ruleName: 'Prepaid Card BIN Rule',
    triggered: isPrepaid,
    score,
    reason
  };
}

export function evaluateBinCountryMatch(context: TransactionContext, binCountry: string): FraudRuleResult {
  if (!context || !binCountry) {
    throw new Error('Invalid context or binCountry provided to evaluateBinCountryMatch');
  }

  const billing = context.billingCountry.toUpperCase();
  const binC = binCountry.toUpperCase();
  const mismatch = billing !== binC;

  return {
    ruleId: 'RULE-BIN-COUNTRY',
    ruleName: 'BIN Country vs Billing Country Match',
    triggered: mismatch,
    score: mismatch ? 35 : 0,
    reason: mismatch ? `BIN country (${binC}) does not match billing country (${billing})` : 'BIN country matches billing country'
  };
}
