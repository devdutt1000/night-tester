import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateNotificationDeliveryFailure(context: TransactionContext, notificationFailures: number): FraudRuleResult {
  if (!context || notificationFailures < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = notificationFailures > 5;
  let score = 0;
  let reason = 'Notification delivery normal';

  if (triggered) {
    score = 15;
    reason = `Multiple SMS/Email notification delivery failures: ${notificationFailures}`;
  }

  return {
    ruleId: 'RULE-NOTIF-FAIL',
    ruleName: 'Notification Delivery Failure Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateAlertBroadcastTrigger(context: TransactionContext, isHighSeverityAlert: boolean): FraudRuleResult {
  if (!context || typeof isHighSeverityAlert !== 'boolean') {
    throw new Error('Invalid parameters provided');
  }

  let score = 0;
  let reason = 'Standard notification level';

  if (isHighSeverityAlert) {
    score = 10;
    reason = 'Urgent fraud alert broadcast triggered to security operations center';
  }

  return {
    ruleId: 'RULE-NOTIF-ALERT',
    ruleName: 'Fraud Alert Broadcast Rule',
    triggered: isHighSeverityAlert,
    score,
    reason
  };
}

export function evaluateSilentModeCheck(context: TransactionContext, isSilentMode: boolean): FraudRuleResult {
  if (!context || typeof isSilentMode !== 'boolean') {
    throw new Error('Invalid parameters provided');
  }

  let score = 0;
  let reason = 'Alert notifications active';

  if (isSilentMode) {
    score = 0;
    reason = 'Merchant operating in silent audit logging mode (no customer alerts)';
  }

  return {
    ruleId: 'RULE-NOTIF-SILENT',
    ruleName: 'Silent Mode Operation Rule',
    triggered: isSilentMode,
    score,
    reason
  };
}
