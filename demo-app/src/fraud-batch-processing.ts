import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateBatchSizeLimit(context: TransactionContext, batchSize: number): FraudRuleResult {
  if (!context || batchSize <= 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = batchSize > 1000;
  let score = 0;
  let reason = 'Batch size within normal limits';

  if (triggered) {
    score = 15;
    reason = `Large evaluation batch size: ${batchSize} transactions`;
  }

  return {
    ruleId: 'RULE-BATCH-SIZE',
    ruleName: 'Batch Size Limitation Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateBatchItemFailureRate(context: TransactionContext, failedItemRatio: number): FraudRuleResult {
  if (!context || failedItemRatio < 0 || failedItemRatio > 1) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = failedItemRatio > 0.05;
  let score = 0;
  let reason = 'Batch item failure rate nominal';

  if (triggered) {
    score = 40;
    reason = `High batch item failure rate: ${(failedItemRatio * 100).toFixed(1)}%`;
  }

  return {
    ruleId: 'RULE-BATCH-FAIL',
    ruleName: 'Batch Item Failure Rate Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateConcurrentBatchLimit(context: TransactionContext, activeBatchCount: number): FraudRuleResult {
  if (!context || activeBatchCount < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = activeBatchCount > 10;
  let score = 0;
  let reason = 'Concurrent batch count within resource limits';

  if (triggered) {
    score = 30;
    reason = `High concurrent batch evaluation load: ${activeBatchCount} active batches`;
  }

  return {
    ruleId: 'RULE-BATCH-CONCURRENCY',
    ruleName: 'Concurrent Batch Limit Rule',
    triggered,
    score,
    reason
  };
}
