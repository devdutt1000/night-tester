import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateTwoFactorUsage(context: TransactionContext, is2faEnabled: boolean): FraudRuleResult {
  if (!context || typeof is2faEnabled !== 'boolean') {
    throw new Error('Invalid parameters provided');
  }

  let score = 0;
  let reason = 'Two-factor authentication enabled on account';

  if (!is2faEnabled) {
    score = 25;
    reason = 'Account does not have two-factor authentication enabled';
  }

  return {
    ruleId: 'RULE-SEC-2FA',
    ruleName: 'Two-Factor Authentication Check Rule',
    triggered: !is2faEnabled,
    score,
    reason
  };
}

export function evaluateRecentCredentialChange(context: TransactionContext, hoursSinceCredentialChange: number): FraudRuleResult {
  if (!context || hoursSinceCredentialChange < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = hoursSinceCredentialChange < 24;
  let score = 0;
  let reason = 'Credential security status stable';

  if (triggered) {
    score = 45;
    reason = `Password or email changed recently (${hoursSinceCredentialChange} hours ago)`;
  }

  return {
    ruleId: 'RULE-SEC-CRED-CHANGE',
    ruleName: 'Recent Credential Change Risk Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateKnownDeviceCheck(context: TransactionContext, isRecognizedDevice: boolean): FraudRuleResult {
  if (!context || typeof isRecognizedDevice !== 'boolean') {
    throw new Error('Invalid parameters provided');
  }

  let score = 0;
  let reason = 'Device is recognized and trusted';

  if (!isRecognizedDevice) {
    score = 30;
    reason = 'Transaction initiated from an unrecognized or new device';
  }

  return {
    ruleId: 'RULE-SEC-DEVICE',
    ruleName: 'Recognized Device Check Rule',
    triggered: !isRecognizedDevice,
    score,
    reason
  };
}
