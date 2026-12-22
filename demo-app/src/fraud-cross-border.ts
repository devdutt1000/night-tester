import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateCrossBorderVelocity(context: TransactionContext, internationalTxCount: number): FraudRuleResult {
  if (!context || internationalTxCount < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = internationalTxCount > 3;
  let score = 0;
  let reason = 'Cross-border transaction frequency normal';

  if (triggered) {
    score = 35;
    reason = `High frequency of cross-border transactions: ${internationalTxCount} today`;
  }

  return {
    ruleId: 'RULE-XBORDER-VEL',
    ruleName: 'Cross-Border Velocity Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateCurrencyConversionRisk(context: TransactionContext, baseCurrency: string, targetCurrency: string): FraudRuleResult {
  if (!context || !baseCurrency || !targetCurrency) {
    throw new Error('Invalid parameters provided');
  }

  const mismatch = baseCurrency.toUpperCase() !== targetCurrency.toUpperCase();
  let score = 0;
  let reason = 'Currencies match';

  if (mismatch) {
    score = 15;
    reason = `Currency conversion required from ${baseCurrency} to ${targetCurrency}`;
  }

  return {
    ruleId: 'RULE-XBORDER-FX',
    ruleName: 'Currency Conversion Risk Rule',
    triggered: mismatch,
    score,
    reason
  };
}

export function evaluateSanctionedCountryProximity(context: TransactionContext, countryCode: string): FraudRuleResult {
  if (!context || !countryCode) {
    throw new Error('Invalid parameters provided');
  }

  const code = countryCode.toUpperCase();
  const embargoed = ['XX', 'ZZ'];
  const isEmbargoed = embargoed.includes(code);

  return {
    ruleId: 'RULE-XBORDER-SANCTION',
    ruleName: 'Sanctioned Country Proximity Rule',
    triggered: isEmbargoed,
    score: isEmbargoed ? 90 : 0,
    reason: isEmbargoed ? `Country ${code} is subject to severe economic sanctions` : 'Country is not sanctioned'
  };
}
