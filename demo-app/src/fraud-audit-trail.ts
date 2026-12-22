import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateWebhookSignatureValidity(context: TransactionContext, isSignatureValid: boolean): FraudRuleResult {
  if (!context || typeof isSignatureValid !== 'boolean') {
    throw new Error('Invalid parameters provided');
  }

  let score = 0;
  let reason = 'Webhook cryptographic signature verified';

  if (!isSignatureValid) {
    score = 75;
    reason = 'Invalid or missing webhook HMAC signature';
  }

  return {
    ruleId: 'RULE-AUDIT-SIG',
    ruleName: 'Webhook Cryptographic Signature Rule',
    triggered: !isSignatureValid,
    score,
    reason
  };
}

export function evaluateAuditLogIntegrity(context: TransactionContext, isAuditHashValid: boolean): FraudRuleResult {
  if (!context || typeof isAuditHashValid !== 'boolean') {
    throw new Error('Invalid parameters provided');
  }

  let score = 0;
  let reason = 'Audit trail integrity verified';

  if (!isAuditHashValid) {
    score = 90;
    reason = 'Audit log chain hash verification failed';
  }

  return {
    ruleId: 'RULE-AUDIT-INTEGRITY',
    ruleName: 'Audit Log Integrity Rule',
    triggered: !isAuditHashValid,
    score,
    reason
  };
}

export function evaluateComplianceRetentionCheck(context: TransactionContext, recordAgeDays: number): FraudRuleResult {
  if (!context || recordAgeDays < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = recordAgeDays > 2555; // 7 years
  let score = 0;
  let reason = 'Retention period within compliance window';

  if (triggered) {
    score = 10;
    reason = `Record age (${recordAgeDays} days) exceeds standard 7-year retention limit`;
  }

  return {
    ruleId: 'RULE-AUDIT-RETENTION',
    ruleName: 'Compliance Retention Period Rule',
    triggered,
    score,
    reason
  };
}
