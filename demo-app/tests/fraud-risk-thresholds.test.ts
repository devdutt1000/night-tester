import { describe, it, expect } from 'vitest';
import { evaluateThresholdScoring, evaluateCriticalThresholdOverride, evaluateCustomRiskThreshold } from '../src/fraud-risk-thresholds.js';
import { FraudRuleResult } from '../src/fraud-types.js';

describe('evaluateThresholdScoring', () => {
  it('throws error for invalid results', () => {
    expect(() => evaluateThresholdScoring(null as any)).toThrow('Invalid rules results array provided to evaluateThresholdScoring');
    expect(() => evaluateThresholdScoring('not an array' as any)).toThrow('Invalid rules results array provided to evaluateThresholdScoring');
  });

  it('calculates total score and risk level correctly', () => {
    const results: FraudRuleResult[] = [
      { ruleId: '1', ruleName: 'A', triggered: true, score: 10 },
      { ruleId: '2', ruleName: 'B', triggered: true, score: 15 },
      { ruleId: '3', ruleName: 'C', triggered: false, score: 50 },
    ];
    // Score = 10 + 15 = 25 (MEDIUM)
    expect(evaluateThresholdScoring(results)).toEqual({ totalScore: 25, riskLevel: 'MEDIUM' });
  });

  it('handles LOW risk level (< 20)', () => {
    const results: FraudRuleResult[] = [{ ruleId: '1', ruleName: 'A', triggered: true, score: 19 }];
    expect(evaluateThresholdScoring(results)).toEqual({ totalScore: 19, riskLevel: 'LOW' });
  });

  it('handles MEDIUM risk level (20 <= score < 50)', () => {
    const results: FraudRuleResult[] = [{ ruleId: '1', ruleName: 'A', triggered: true, score: 49 }];
    expect(evaluateThresholdScoring(results)).toEqual({ totalScore: 49, riskLevel: 'MEDIUM' });
  });

  it('handles HIGH risk level (50 <= score < 80)', () => {
    const results: FraudRuleResult[] = [{ ruleId: '1', ruleName: 'A', triggered: true, score: 79 }];
    expect(evaluateThresholdScoring(results)).toEqual({ totalScore: 79, riskLevel: 'HIGH' });
  });

  it('handles CRITICAL risk level (score >= 80)', () => {
    const results: FraudRuleResult[] = [{ ruleId: '1', ruleName: 'A', triggered: true, score: 80 }];
    expect(evaluateThresholdScoring(results)).toEqual({ totalScore: 80, riskLevel: 'CRITICAL' });
  });
});

describe('evaluateCriticalThresholdOverride', () => {
  it('throws error for invalid results', () => {
    expect(() => evaluateCriticalThresholdOverride(null as any)).toThrow('Invalid results array provided to evaluateCriticalThresholdOverride');
  });

  it('returns true if any triggered rule score >= 50', () => {
    const results: FraudRuleResult[] = [
      { ruleId: '1', ruleName: 'A', triggered: true, score: 40 },
      { ruleId: '2', ruleName: 'B', triggered: true, score: 50 },
    ];
    expect(evaluateCriticalThresholdOverride(results)).toBe(true);
  });

  it('returns false if no rule has score >= 50', () => {
    const results: FraudRuleResult[] = [
      { ruleId: '1', ruleName: 'A', triggered: true, score: 49 },
      { ruleId: '2', ruleName: 'B', triggered: false, score: 60 },
    ];
    expect(evaluateCriticalThresholdOverride(results)).toBe(false);
  });
});

describe('evaluateCustomRiskThreshold', () => {
  it('throws error for non-numeric inputs', () => {
    expect(() => evaluateCustomRiskThreshold('a' as any, 10)).toThrow('Invalid numeric parameters provided to evaluateCustomRiskThreshold');
    expect(() => evaluateCustomRiskThreshold(10, 'a' as any)).toThrow('Invalid numeric parameters provided to evaluateCustomRiskThreshold');
  });

  it('throws error for negative limit', () => {
    expect(() => evaluateCustomRiskThreshold(10, -1)).toThrow('Custom limit cannot be negative');
  });

  it('returns true if score >= limit', () => {
    expect(evaluateCustomRiskThreshold(100, 50)).toBe(true);
    expect(evaluateCustomRiskThreshold(50, 50)).toBe(true);
  });

  it('returns false if score < limit', () => {
    expect(evaluateCustomRiskThreshold(49, 50)).toBe(false);
  });
});
