import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateCountryBlocklist(context: TransactionContext, blockedCountries: string[]): FraudRuleResult {
  if (!context || !blockedCountries || !Array.isArray(blockedCountries)) {
    throw new Error('Invalid parameters provided');
  }

  const country = context.shippingCountry.toUpperCase();
  const isBlocked = blockedCountries.map(c => c.toUpperCase()).includes(country);

  return {
    ruleId: 'RULE-POL-BLOCKLIST',
    ruleName: 'Country Blocklist Enforcement Rule',
    triggered: isBlocked,
    score: isBlocked ? 100 : 0,
    reason: isBlocked ? `Country ${country} is on the strict blocklist` : 'Country is permitted'
  };
}

export function evaluateMerchantPolicyOverride(context: TransactionContext, overrideAllowed: boolean): FraudRuleResult {
  if (!context || typeof overrideAllowed !== 'boolean') {
    throw new Error('Invalid parameters provided');
  }

  let score = 0;
  let reason = 'Standard policy enforcement';

  if (overrideAllowed) {
    score = -30;
    reason = 'Merchant policy override whitelist applied';
  }

  return {
    ruleId: 'RULE-POL-OVERRIDE',
    ruleName: 'Merchant Policy Whitelist Override Rule',
    triggered: overrideAllowed,
    score,
    reason
  };
}

export function evaluateExemptionCriteria(context: TransactionContext, isExemptCategory: boolean): FraudRuleResult {
  if (!context || typeof isExemptCategory !== 'boolean') {
    throw new Error('Invalid parameters provided');
  }

  let score = 0;
  let reason = 'Standard transaction policy applies';

  if (isExemptCategory) {
    score = -25;
    reason = 'Transaction qualifies for regulatory PSD2 / SCA exemption';
  }

  return {
    ruleId: 'RULE-POL-EXEMPT',
    ruleName: 'Regulatory Exemption Rule',
    triggered: isExemptCategory,
    score,
    reason
  };
}
