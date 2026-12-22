import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateVelocityByIp(context: TransactionContext, recentIpCount: number): FraudRuleResult {
  if (!context || recentIpCount < 0) {
    throw new Error('Invalid context or recentIpCount provided to evaluateVelocityByIp');
  }

  let triggered = false;
  let score = 0;
  let reason = '';

  if (recentIpCount > 20) {
    triggered = true;
    score = 50;
    reason = `Excessive transactions from IP address: ${recentIpCount} in window`;
  } else if (recentIpCount > 10) {
    triggered = true;
    score = 30;
    reason = `Elevated transactions from IP address: ${recentIpCount} in window`;
  } else {
    reason = 'IP velocity within normal limits';
  }

  return {
    ruleId: 'RULE-VEL-IP',
    ruleName: 'IP Address Velocity Check',
    triggered,
    score,
    reason
  };
}

export function evaluateVelocityByUser(context: TransactionContext, recentUserCount: number): FraudRuleResult {
  if (!context || recentUserCount < 0) {
    throw new Error('Invalid context or recentUserCount provided to evaluateVelocityByUser');
  }

  let triggered = false;
  let score = 0;
  let reason = '';

  if (recentUserCount > 5) {
    triggered = true;
    score = 45;
    reason = `User account velocity exceeded: ${recentUserCount} recent transactions`;
  } else if (recentUserCount > 3) {
    triggered = true;
    score = 25;
    reason = `Moderate user velocity: ${recentUserCount} recent transactions`;
  } else {
    reason = 'User velocity normal';
  }

  return {
    ruleId: 'RULE-VEL-USER',
    ruleName: 'User Account Velocity Check',
    triggered,
    score,
    reason
  };
}

export function evaluateDeviceFingerprintVelocity(context: TransactionContext, deviceTxCount: number): FraudRuleResult {
  if (!context || deviceTxCount < 0) {
    throw new Error('Invalid context or deviceTxCount provided to evaluateDeviceFingerprintVelocity');
  }

  let triggered = false;
  let score = 0;
  let reason = '';

  if (deviceTxCount > 8) {
    triggered = true;
    score = 40;
    reason = `Multiple accounts sharing device fingerprint: ${deviceTxCount} txs`;
  } else {
    reason = 'Device fingerprint velocity normal';
  }

  return {
    ruleId: 'RULE-VEL-DEVICE',
    ruleName: 'Device Fingerprint Velocity Check',
    triggered,
    score,
    reason
  };
}
