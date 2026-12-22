import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateCountryMismatch(context: TransactionContext): FraudRuleResult {
  if (!context || !context.billingCountry || !context.shippingCountry) {
    throw new Error('Invalid context or countries provided to evaluateCountryMismatch');
  }

  const billing = context.billingCountry.toUpperCase();
  const shipping = context.shippingCountry.toUpperCase();
  const isMismatch = billing !== shipping;

  let score = 0;
  let reason = 'Billing and shipping countries match';

  if (isMismatch) {
    score = 25;
    reason = `Country mismatch: billing is ${billing}, shipping is ${shipping}`;
  }

  return {
    ruleId: 'RULE-ADDR-COUNTRY',
    ruleName: 'Billing/Shipping Country Mismatch Rule',
    triggered: isMismatch,
    score,
    reason
  };
}

export function evaluateHighRiskCountryMismatch(context: TransactionContext): FraudRuleResult {
  if (!context || !context.shippingCountry) {
    throw new Error('Invalid context or shippingCountry provided');
  }

  const highRiskCountries = ['XX', 'YY', 'ZZ'];
  const shipping = context.shippingCountry.toUpperCase();
  const isHighRisk = highRiskCountries.includes(shipping);

  return {
    ruleId: 'RULE-ADDR-HIGH-RISK',
    ruleName: 'High Risk Shipping Destination Rule',
    triggered: isHighRisk,
    score: isHighRisk ? 50 : 0,
    reason: isHighRisk ? `Shipping destination ${shipping} is high risk` : 'Shipping destination is standard'
  };
}

export function evaluateAddressCompleteness(context: TransactionContext, addressLine1?: string, postalCode?: string): FraudRuleResult {
  if (!context) {
    throw new Error('Invalid context provided to evaluateAddressCompleteness');
  }

  let missingFields = 0;
  if (!addressLine1 || addressLine1.trim() === '') {
    missingFields++;
  }
  if (!postalCode || postalCode.trim() === '') {
    missingFields++;
  }

  const triggered = missingFields > 0;
  let score = 0;
  let reason = 'Address details complete';

  if (missingFields === 1) {
    score = 15;
    reason = 'Missing some address details (e.g. postal code or address line)';
  } else if (missingFields > 1) {
    score = 30;
    reason = 'Critical address details missing';
  }

  return {
    ruleId: 'RULE-ADDR-COMPLETE',
    ruleName: 'Address Completeness Check',
    triggered,
    score,
    reason
  };
}
