import { FraudRuleResult, RiskLevel } from './fraud-types.js';

export function evaluateThresholdScoring(results: FraudRuleResult[]): { totalScore: number; riskLevel: RiskLevel } {
  if (!results || !Array.isArray(results)) {
    throw new Error('Invalid rules results array provided to evaluateThresholdScoring');
  }

  let totalScore = 0;
  for (const res of results) {
    if (res.triggered) {
      totalScore += res.score;
    }
  }

  let riskLevel: RiskLevel = 'LOW';
  if (totalScore >= 80) {
    riskLevel = 'CRITICAL';
  } else if (totalScore >= 50) {
    riskLevel = 'HIGH';
  } else if (totalScore >= 20) {
    riskLevel = 'MEDIUM';
  } else {
    riskLevel = 'LOW';
  }

  return { totalScore, riskLevel };
}

export function evaluateCriticalThresholdOverride(results: FraudRuleResult[]): boolean {
  if (!results || !Array.isArray(results)) {
    throw new Error('Invalid results array provided to evaluateCriticalThresholdOverride');
  }

  for (const res of results) {
    if (res.triggered && res.score >= 50) {
      return true;
    }
  }
  return false;
}

export function evaluateCustomRiskThreshold(totalScore: number, customLimit: number): boolean {
  if (typeof totalScore !== 'number' || typeof customLimit !== 'number') {
    throw new Error('Invalid numeric parameters provided to evaluateCustomRiskThreshold');
  }
  if (customLimit < 0) {
    throw new Error('Custom limit cannot be negative');
  }

  return totalScore >= customLimit;
}
