import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateTokenReuseCount(context: TransactionContext, tokenReuseCount: number): FraudRuleResult {
  if (!context || tokenReuseCount < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = tokenReuseCount > 10;
  let score = 0;
  let reason = 'Token reuse frequency normal';

  if (triggered) {
    score = 40;
    reason = `Payment token reused excessively: ${tokenReuseCount} times`;
  }

  return {
    ruleId: 'RULE-TOKEN-REUSE',
    ruleName: 'Payment Token Reuse Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateExpiredTokenAttempt(context: TransactionContext, isTokenExpired: boolean): FraudRuleResult {
  if (!context || typeof isTokenExpired !== 'boolean') {
    throw new Error('Invalid parameters provided');
  }

  let score = 0;
  let reason = 'Payment token is active and valid';

  if (isTokenExpired) {
    score = 50;
    reason = 'Attempted transaction using an expired or revoked payment token';
  }

  return {
    ruleId: 'RULE-TOKEN-EXPIRED',
    ruleName: 'Expired Payment Token Rule',
    triggered: isTokenExpired,
    score,
    reason
  };
}

export function evaluateTokenDeviceMismatch(context: TransactionContext, tokenDeviceFingerprint: string): FraudRuleResult {
  if (!context || !tokenDeviceFingerprint) {
    throw new Error('Invalid parameters provided');
  }

  const mismatch = context.deviceFingerprint !== tokenDeviceFingerprint;
  let score = 0;
  let reason = 'Token device fingerprint matches current session';

  if (mismatch) {
    score = 35;
    reason = 'Payment token originated from a different device fingerprint';
  }

  return {
    ruleId: 'RULE-TOKEN-DEVICE',
    ruleName: 'Token Device Mismatch Rule',
    triggered: mismatch,
    score,
    reason
  };
}
