export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface TransactionContext {
  transactionId: string;
  userId: string;
  amount: number;
  currency: string;
  ipAddress: string;
  deviceFingerprint: string;
  billingCountry: string;
  shippingCountry: string;
  cardBin: string;
  timestamp: string;
  merchantId: string;
}

export interface FraudRuleResult {
  ruleId: string;
  ruleName: string;
  triggered: boolean;
  score: number;
  reason?: string;
}

export interface FraudEvaluation {
  transactionId: string;
  overallScore: number;
  riskLevel: RiskLevel;
  triggeredRules: FraudRuleResult[];
  requiresManualReview: boolean;
  action: 'ALLOW' | 'REVIEW' | 'BLOCK';
}

export function calculateRiskLevel(score: number): RiskLevel {
  if (score < 20) {
    return 'LOW';
  } else if (score < 50) {
    return 'MEDIUM';
  } else if (score < 80) {
    return 'HIGH';
  } else {
    return 'CRITICAL';
  }
}

export function determineAction(riskLevel: RiskLevel): 'ALLOW' | 'REVIEW' | 'BLOCK' {
  switch (riskLevel) {
    case 'LOW':
      return 'ALLOW';
    case 'MEDIUM':
      return 'ALLOW';
    case 'HIGH':
      return 'REVIEW';
    case 'CRITICAL':
      return 'BLOCK';
    default:
      return 'REVIEW';
  }
}

export function validateTransactionContext(context: TransactionContext): void {
  if (!context.transactionId || context.transactionId.trim() === '') {
    throw new Error('Invalid transactionId: must be a non-empty string');
  }
  if (context.amount <= 0) {
    throw new Error('Invalid amount: must be greater than zero');
  }
  if (!context.currency || context.currency.length !== 3) {
    throw new Error('Invalid currency: must be a 3-character ISO code');
  }
}
