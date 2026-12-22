import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateMachineLearningModelDrift(context: TransactionContext, modelAnomalyScore: number): FraudRuleResult {
  if (!context || modelAnomalyScore < 0 || modelAnomalyScore > 100) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = modelAnomalyScore > 75;
  let score = 0;
  let reason = 'ML model anomaly score normal';

  if (triggered) {
    score = 50;
    reason = `Neural fraud model anomaly score high: ${modelAnomalyScore}`;
  }

  return {
    ruleId: 'RULE-AI-ANOMALY',
    ruleName: 'ML Model Anomaly Detection Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateEnsembleModelConsensus(context: TransactionContext, ensembleAgreementRatio: number): FraudRuleResult {
  if (!context || ensembleAgreementRatio < 0 || ensembleAgreementRatio > 1) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = ensembleAgreementRatio < 0.5;
  let score = 0;
  let reason = 'Ensemble models consensus reached';

  if (triggered) {
    score = 30;
    reason = `Low ensemble agreement ratio: ${(ensembleAgreementRatio * 100).toFixed(0)}%`;
  }

  return {
    ruleId: 'RULE-AI-CONSENSUS',
    ruleName: 'Ensemble Model Consensus Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateFeatureImputationRisk(context: TransactionContext, missingFeatureCount: number): FraudRuleResult {
  if (!context || missingFeatureCount < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = missingFeatureCount > 4;
  let score = 0;
  let reason = 'Feature completeness normal';

  if (triggered) {
    score = 25;
    reason = `High number of imputed/missing feature attributes: ${missingFeatureCount}`;
  }

  return {
    ruleId: 'RULE-AI-IMPUTATION',
    ruleName: 'Feature Imputation Risk Rule',
    triggered,
    score,
    reason
  };
}
