import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateSchemaValidationFailure(context: TransactionContext, validationErrorCount: number): FraudRuleResult {
  if (!context || validationErrorCount < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = validationErrorCount > 0;
  let score = 0;
  let reason = 'Payload schema validates successfully';

  if (triggered) {
    score = 40;
    reason = `Incoming payload schema validation errors: ${validationErrorCount}`;
  }

  return {
    ruleId: 'RULE-VAL-SCHEMA',
    ruleName: 'Payload Schema Validation Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateSanitizationStripping(context: TransactionContext, sanitizedFieldCount: number): FraudRuleResult {
  if (!context || sanitizedFieldCount < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = sanitizedFieldCount > 0;
  let score = 0;
  let reason = 'Input data clean';

  if (triggered) {
    score = 25;
    reason = `Potential injection characters stripped from ${sanitizedFieldCount} fields`;
  }

  return {
    ruleId: 'RULE-VAL-SANITIZE',
    ruleName: 'Input Sanitization Rule',
    triggered,
    score,
    reason
  };
}

export function evaluatePayloadSizeBoundary(context: TransactionContext, payloadBytes: number): FraudRuleResult {
  if (!context || payloadBytes < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = payloadBytes > 65536; // 64KB
  let score = 0;
  let reason = 'Payload size within limits';

  if (triggered) {
    score = 30;
    reason = `Excessive transaction payload size: ${payloadBytes} bytes`;
  }

  return {
    ruleId: 'RULE-VAL-SIZE',
    ruleName: 'Payload Size Boundary Rule',
    triggered,
    score,
    reason
  };
}
