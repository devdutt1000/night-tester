import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateShippingVelocityAnomaly(context: TransactionContext, addressTxCountLast24h: number): FraudRuleResult {
  if (!context || addressTxCountLast24h < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = addressTxCountLast24h > 5;
  let score = 0;
  let reason = 'Shipping address velocity normal';

  if (triggered) {
    score = 45;
    reason = `High volume of orders shipped to same address: ${addressTxCountLast24h} in 24h`;
  }

  return {
    ruleId: 'RULE-SHIP-VEL',
    ruleName: 'Shipping Address Velocity Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateAddressNormalizationRisk(context: TransactionContext, hasNormalizationWarning: boolean): FraudRuleResult {
  if (!context || typeof hasNormalizationWarning !== 'boolean') {
    throw new Error('Invalid parameters provided');
  }

  let score = 0;
  let reason = 'Shipping address normalized successfully';

  if (hasNormalizationWarning) {
    score = 15;
    reason = 'Address normalization returned corrected suite/street formatting warnings';
  }

  return {
    ruleId: 'RULE-SHIP-NORM',
    ruleName: 'Address Normalization Warning Rule',
    triggered: hasNormalizationWarning,
    score,
    reason
  };
}

export function evaluateCommercialRecipientMismatch(context: TransactionContext, isResidentialAddress: boolean, merchantType: string): FraudRuleResult {
  if (!context || typeof isResidentialAddress !== 'boolean' || !merchantType) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = !isResidentialAddress && merchantType === 'B2C_RETAIL';
  let score = 0;
  let reason = 'Recipient address type matches merchant model';

  if (triggered) {
    score = 20;
    reason = 'Commercial address used for high-risk B2C retail consumer order';
  }

  return {
    ruleId: 'RULE-SHIP-TYPE',
    ruleName: 'Commercial Recipient Mismatch Rule',
    triggered,
    score,
    reason
  };
}
