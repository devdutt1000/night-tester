import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateCompositeRiskScore(context: TransactionContext, subScores: number[]): FraudRuleResult {
  if (!context || !subScores || !Array.isArray(subScores)) {
    throw new Error('Invalid parameters provided');
  }

  const sum = subScores.reduce((acc, val) => acc + val, 0);
  const average = subScores.length > 0 ? sum / subScores.length : 0;
  const triggered = average > 40;

  return {
    ruleId: 'RULE-COMP-SCORE',
    ruleName: 'Composite Risk Score Synthesis Rule',
    triggered,
    score: Math.round(average),
    reason: triggered ? `Composite average risk score elevated: ${average.toFixed(1)}` : 'Composite risk score within normal range'
  };
}

export function evaluateEnforcementActionMapping(context: TransactionContext, finalScore: number): FraudRuleResult {
  if (!context || finalScore < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = finalScore >= 50;
  let score = finalScore;
  let reason = 'Action mapped successfully';

  if (finalScore >= 80) {
    reason = `Critical risk score (${finalScore}) triggers automated block action`;
  } else if (finalScore >= 50) {
    reason = `High risk score (${finalScore}) triggers manual review routing`;
  } else {
    reason = `Score (${finalScore}) permits automatic transaction approval`;
  }

  return {
    ruleId: 'RULE-COMP-ACTION',
    ruleName: 'Enforcement Action Mapping Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateDecisionAuditTrailLink(context: TransactionContext, auditId: string): FraudRuleResult {
  if (!context || !auditId) {
    throw new Error('Invalid parameters provided');
  }

  const isValid = auditId.length >= 10;

  return {
    ruleId: 'RULE-COMP-AUDIT',
    ruleName: 'Decision Audit Trail Linking Rule',
    triggered: !isValid,
    score: !isValid ? 25 : 0,
    reason: isValid ? `Decision correctly linked to audit ID ${auditId}` : 'Invalid or missing audit trail identifier'
  };
}
