import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateWebhookDeliveryFailure(context: TransactionContext, failureCount: number): FraudRuleResult {
  if (!context || failureCount < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = failureCount > 3;
  let score = 0;
  let reason = 'Webhook delivery history clean';

  if (triggered) {
    score = 25;
    reason = `Multiple webhook endpoint delivery failures: ${failureCount}`;
  }

  return {
    ruleId: 'RULE-INT-WEBHOOK',
    ruleName: 'Webhook Endpoint Failure Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateApiKeyIPRestriction(context: TransactionContext, isApiKeyIpValid: boolean): FraudRuleResult {
  if (!context || typeof isApiKeyIpValid !== 'boolean') {
    throw new Error('Invalid parameters provided');
  }

  let score = 0;
  let reason = 'API key request originates from authorized IP range';

  if (!isApiKeyIpValid) {
    score = 60;
    reason = 'API key used from an unauthorized IP address';
  }

  return {
    ruleId: 'RULE-INT-APIKEY',
    ruleName: 'API Key IP Restriction Rule',
    triggered: !isApiKeyIpValid,
    score,
    reason
  };
}

export function evaluateApiRateLimitBreach(context: TransactionContext, requestsPerMinute: number): FraudRuleResult {
  if (!context || requestsPerMinute < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = requestsPerMinute > 100;
  let score = 0;
  let reason = 'API request rate within limits';

  if (triggered) {
    score = 40;
    reason = `API rate limit exceeded: ${requestsPerMinute} rpm`;
  }

  return {
    ruleId: 'RULE-INT-RATELIMIT',
    ruleName: 'API Rate Limit Breach Rule',
    triggered,
    score,
    reason
  };
}
