import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateLegacySystemFallback(context: TransactionContext, isLegacyFallbackActive: boolean): FraudRuleResult {
  if (!context || typeof isLegacyFallbackActive !== 'boolean') {
    throw new Error('Invalid parameters provided');
  }

  let score = 0;
  let reason = 'Primary scoring engine active';

  if (isLegacyFallbackActive) {
    score = 15;
    reason = 'Fallback to legacy rule engine parser active due to primary timeout';
  }

  return {
    ruleId: 'RULE-LEGACY-FALLBACK',
    ruleName: 'Legacy Engine Fallback Rule',
    triggered: isLegacyFallbackActive,
    score,
    reason
  };
}

export function evaluateDeprecatedRuleDeprecation(context: TransactionContext, ruleCode: string): FraudRuleResult {
  if (!context || !ruleCode) {
    throw new Error('Invalid parameters provided');
  }

  const code = ruleCode.trim().toUpperCase();
  const isDeprecated = code.startsWith('DEPRECATED-') || code.includes('OLD-');

  return {
    ruleId: 'RULE-LEGACY-DEPRECATED',
    ruleName: 'Deprecated Rule Deprecation Warning',
    triggered: isDeprecated,
    score: isDeprecated ? 10 : 0,
    reason: isDeprecated ? `Rule ${code} is deprecated and scheduled for removal` : 'Rule is active'
  };
}

export function evaluateLegacySchemaMigrationStatus(context: TransactionContext, isMigrated: boolean): FraudRuleResult {
  if (!context || typeof isMigrated !== 'boolean') {
    throw new Error('Invalid parameters provided');
  }

  let score = 0;
  let reason = 'Schema fully migrated';

  if (!isMigrated) {
    score = 20;
    reason = 'Transaction context requires legacy schema transformation wrapper';
  }

  return {
    ruleId: 'RULE-LEGACY-MIGRATION',
    ruleName: 'Legacy Schema Migration Rule',
    triggered: !isMigrated,
    score,
    reason
  };
}
