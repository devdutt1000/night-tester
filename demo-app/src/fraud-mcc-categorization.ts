import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateHighRiskCategoryMerchant(context: TransactionContext, mccCode: string): FraudRuleResult {
  if (!context || !mccCode) {
    throw new Error('Invalid parameters provided');
  }

  const code = mccCode.trim();
  const highRiskMccs = ['7995', '6051', '4829', '5967'];
  const isHighRisk = highRiskMccs.includes(code);

  return {
    ruleId: 'RULE-MCC-RISK',
    ruleName: 'Merchant Category Code (MCC) Risk Rule',
    triggered: isHighRisk,
    score: isHighRisk ? 40 : 0,
    reason: isHighRisk ? `MCC ${code} is classified as high risk (gambling/crypto/remittance/adult)` : 'MCC category is standard'
  };
}

export function evaluateMccBillingMismatch(context: TransactionContext, expectedMccPrefix: string): FraudRuleResult {
  if (!context || !expectedMccPrefix) {
    throw new Error('Invalid parameters provided');
  }

  const matches = context.merchantId.startsWith(expectedMccPrefix);
  let score = 0;
  let reason = 'Merchant ID prefix matches expected category';

  if (!matches) {
    score = 25;
    reason = `Merchant ID does not match expected category prefix ${expectedMccPrefix}`;
  }

  return {
    ruleId: 'RULE-MCC-MISMATCH',
    ruleName: 'Merchant Category Mismatch Rule',
    triggered: !matches,
    score,
    reason
  };
}

export function evaluateRestrictedGoodsCategory(context: TransactionContext, productCategory: string): FraudRuleResult {
  if (!context || !productCategory) {
    throw new Error('Invalid parameters provided');
  }

  const category = productCategory.toUpperCase();
  const restricted = ['WEAPONS', 'PHARMACEUTICALS', 'ADULT', 'COUNTERFEIT'];
  const isRestricted = restricted.includes(category);

  return {
    ruleId: 'RULE-MCC-RESTRICTED',
    ruleName: 'Restricted Goods Category Rule',
    triggered: isRestricted,
    score: isRestricted ? 60 : 0,
    reason: isRestricted ? `Product category ${category} is restricted or high liability` : 'Product category is allowed'
  };
}
