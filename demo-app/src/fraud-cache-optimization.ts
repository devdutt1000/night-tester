import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateCacheHitEfficiency(context: TransactionContext, cacheHitRatio: number): FraudRuleResult {
  if (!context || cacheHitRatio < 0 || cacheHitRatio > 1) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = cacheHitRatio < 0.5;
  let score = 0;
  let reason = 'Cache hit ratio optimal';

  if (triggered) {
    score = 10;
    reason = `Low rule cache hit ratio: ${(cacheHitRatio * 100).toFixed(0)}%`;
  }

  return {
    ruleId: 'RULE-CACHE-HIT',
    ruleName: 'Cache Hit Efficiency Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateStaleCacheInvalidation(context: TransactionContext, cacheAgeMinutes: number): FraudRuleResult {
  if (!context || cacheAgeMinutes < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = cacheAgeMinutes > 60;
  let score = 0;
  let reason = 'Cache entries fresh';

  if (triggered) {
    score = 20;
    reason = `Cache age exceeds TTL threshold: ${cacheAgeMinutes} minutes`;
  }

  return {
    ruleId: 'RULE-CACHE-STALE',
    ruleName: 'Stale Cache Invalidation Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateMemoryConsumptionLimit(context: TransactionContext, memoryUsedMb: number): FraudRuleResult {
  if (!context || memoryUsedMb < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = memoryUsedMb > 1024;
  let score = 0;
  let reason = 'Rule engine memory consumption normal';

  if (triggered) {
    score = 35;
    reason = `High memory consumption in cache store: ${memoryUsedMb} MB`;
  }

  return {
    ruleId: 'RULE-CACHE-MEMORY',
    ruleName: 'Cache Memory Consumption Rule',
    triggered,
    score,
    reason
  };
}
