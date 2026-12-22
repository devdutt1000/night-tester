import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateWebhookEndpointRetryLimit(context: TransactionContext, retryCount: number): FraudRuleResult {
  if (!context || retryCount < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = retryCount > 5;
  let score = 0;
  let reason = 'Webhook retry count within normal parameters';

  if (triggered) {
    score = 25;
    reason = `Webhook endpoint delivery exceeded retry attempts: ${retryCount}`;
  }

  return {
    ruleId: 'RULE-DISP-RETRY',
    ruleName: 'Webhook Dispatch Retry Limit Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateDeadLetterQueueDepth(context: TransactionContext, dlqDepth: number): FraudRuleResult {
  if (!context || dlqDepth < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = dlqDepth > 50;
  let score = 0;
  let reason = 'Dead letter queue depth is low';

  if (triggered) {
    score = 40;
    reason = `High dead letter queue accumulation: ${dlqDepth} undelivered events`;
  }

  return {
    ruleId: 'RULE-DISP-DLQ',
    ruleName: 'Dead Letter Queue Accumulation Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateDispatchTimeoutThreshold(context: TransactionContext, responseTimeMs: number): FraudRuleResult {
  if (!context || responseTimeMs < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = responseTimeMs > 5000;
  let score = 0;
  let reason = 'Webhook endpoint responded within acceptable latency';

  if (triggered) {
    score = 20;
    reason = `Webhook dispatch response time slow: ${responseTimeMs} ms`;
  }

  return {
    ruleId: 'RULE-DISP-TIMEOUT',
    ruleName: 'Webhook Dispatch Latency Rule',
    triggered,
    score,
    reason
  };
}
