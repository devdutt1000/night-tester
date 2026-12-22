import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateRuleDependencyCircularCheck(context: TransactionContext, dependencyDepth: number): FraudRuleResult {
  if (!context || dependencyDepth < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = dependencyDepth > 10;
  let score = 0;
  let reason = 'Rule dependency graph depth normal';

  if (triggered) {
    score = 30;
    reason = `Excessive rule chain recursion depth: ${dependencyDepth}`;
  }

  return {
    ruleId: 'RULE-ENG-DEPTH',
    ruleName: 'Rule Dependency Recursion Depth Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateEngineExecutionTimeout(context: TransactionContext, executionTimeMs: number): FraudRuleResult {
  if (!context || executionTimeMs < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = executionTimeMs > 250;
  let score = 0;
  let reason = 'Rule engine execution completed within timeframe';

  if (triggered) {
    score = 25;
    reason = `Rule evaluation latency exceeded budget: ${executionTimeMs} ms`;
  }

  return {
    ruleId: 'RULE-ENG-TIMEOUT',
    ruleName: 'Engine Execution Latency Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateRuleVersionCompatibility(context: TransactionContext, ruleSchemaVersion: string): FraudRuleResult {
  if (!context || !ruleSchemaVersion) {
    throw new Error('Invalid parameters provided');
  }

  const version = ruleSchemaVersion.trim();
  const isCompatible = version.startsWith('v2.') || version.startsWith('v3.');

  return {
    ruleId: 'RULE-ENG-VERSION',
    ruleName: 'Rule Schema Version Compatibility Rule',
    triggered: !isCompatible,
    score: !isCompatible ? 50 : 0,
    reason: isCompatible ? `Rule schema version ${version} is supported` : `Incompatible rule schema version: ${version}`
  };
}
