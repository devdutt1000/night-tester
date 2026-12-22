import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateMarketplaceSellerRisk(context: TransactionContext, sellerRiskScore: number): FraudRuleResult {
  if (!context || sellerRiskScore < 0 || sellerRiskScore > 100) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = sellerRiskScore > 50;
  let score = 0;
  let reason = 'Seller risk score within limits';

  if (triggered) {
    score = 35;
    reason = `Marketplace seller has elevated risk score: ${sellerRiskScore}`;
  }

  return {
    ruleId: 'RULE-MKT-SELLER',
    ruleName: 'Marketplace Seller Risk Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateP2pEscrowRisk(context: TransactionContext, escrowDays: number): FraudRuleResult {
  if (!context || escrowDays < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = escrowDays === 0;
  let score = 0;
  let reason = 'Escrow release period standard';

  if (triggered) {
    score = 25;
    reason = 'Immediate escrow release requested for P2P transaction';
  }

  return {
    ruleId: 'RULE-MKT-ESCROW',
    ruleName: 'P2P Escrow Release Risk Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateItemPriceOutlier(context: TransactionContext, medianMarketPrice: number): FraudRuleResult {
  if (!context || medianMarketPrice <= 0) {
    throw new Error('Invalid parameters provided');
  }

  const ratio = context.amount / medianMarketPrice;
  const triggered = ratio < 0.1 || ratio > 10;
  let score = 0;
  let reason = 'Item price aligns with market median';

  if (triggered) {
    score = 40;
    reason = `Extreme price outlier: transaction amount is ${(ratio * 100).toFixed(0)}% of market median`;
  }

  return {
    ruleId: 'RULE-MKT-PRICE',
    ruleName: 'Marketplace Price Outlier Rule',
    triggered,
    score,
    reason
  };
}
