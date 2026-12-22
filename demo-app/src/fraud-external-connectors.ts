import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateWebhookSignatureVersion(context: TransactionContext, signatureVersion: string): FraudRuleResult {
  if (!context || !signatureVersion) {
    throw new Error('Invalid parameters provided');
  }

  const ver = signatureVersion.trim();
  const isSupported = ver === 'v1' || ver === 'v2';

  return {
    ruleId: 'RULE-EXT-SIGVER',
    ruleName: 'External Webhook Signature Version Rule',
    triggered: !isSupported,
    score: !isSupported ? 35 : 0,
    reason: isSupported ? `Webhook signature version ${ver} supported` : `Unsupported signature version: ${ver}`
  };
}

export function evaluateIdempotencyKeyDuplication(context: TransactionContext, isIdempotencyKeyReused: boolean): FraudRuleResult {
  if (!context || typeof isIdempotencyKeyReused !== 'boolean') {
    throw new Error('Invalid parameters provided');
  }

  let score = 0;
  let reason = 'Idempotency key unique';

  if (isIdempotencyKeyReused) {
    score = 20;
    reason = 'Duplicate idempotency key used for different transaction context';
  }

  return {
    ruleId: 'RULE-EXT-IDEMPOTENCY',
    ruleName: 'Idempotency Key Validation Rule',
    triggered: isIdempotencyKeyReused,
    score,
    reason
  };
}

export function evaluatePartnerConnectorHealth(context: TransactionContext, connectorErrorRate: number): FraudRuleResult {
  if (!context || connectorErrorRate < 0 || connectorErrorRate > 1) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = connectorErrorRate > 0.1;
  let score = 0;
  let reason = 'Partner fraud connector healthy';

  if (triggered) {
    score = 30;
    reason = `External partner connector error rate elevated: ${(connectorErrorRate * 100).toFixed(1)}%`;
  }

  return {
    ruleId: 'RULE-EXT-CONNECTOR',
    ruleName: 'Partner Connector Health Rule',
    triggered,
    score,
    reason
  };
}
