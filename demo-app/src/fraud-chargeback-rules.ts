import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateChargebackHistory(context: TransactionContext, userChargebackCount: number): FraudRuleResult {
  if (!context || userChargebackCount < 0) {
    throw new Error('Invalid context or userChargebackCount provided to evaluateChargebackHistory');
  }

  let triggered = false;
  let score = 0;
  let reason = '';

  if (userChargebackCount >= 3) {
    triggered = true;
    score = 75;
    reason = `User has high past chargeback count: ${userChargebackCount}`;
  } else if (userChargebackCount > 0) {
    triggered = true;
    score = 40;
    reason = `User has prior chargebacks: ${userChargebackCount}`;
  } else {
    reason = 'No prior chargebacks recorded for user';
  }

  return {
    ruleId: 'RULE-CB-HISTORY',
    ruleName: 'User Chargeback History Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateIpChargebackRate(context: TransactionContext, ipChargebackRate: number): FraudRuleResult {
  if (!context || ipChargebackRate < 0 || ipChargebackRate > 1) {
    throw new Error('Invalid context or ipChargebackRate (must be between 0 and 1)');
  }

  let triggered = false;
  let score = 0;
  let reason = '';

  if (ipChargebackRate > 0.15) {
    triggered = true;
    score = 60;
    reason = `IP address has excessive chargeback rate: ${(ipChargebackRate * 100).toFixed(1)}%`;
  } else if (ipChargebackRate > 0.05) {
    triggered = true;
    score = 30;
    reason = `IP address has elevated chargeback rate: ${(ipChargebackRate * 100).toFixed(1)}%`;
  } else {
    reason = 'IP chargeback rate within normal limits';
  }

  return {
    ruleId: 'RULE-CB-IP-RATE',
    ruleName: 'IP Chargeback Rate Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateBinChargebackRisk(context: TransactionContext, binChargebackRate: number): FraudRuleResult {
  if (!context || binChargebackRate < 0 || binChargebackRate > 1) {
    throw new Error('Invalid context or binChargebackRate provided');
  }

  let triggered = false;
  let score = 0;
  let reason = '';

  if (binChargebackRate > 0.10) {
    triggered = true;
    score = 50;
    reason = `Card BIN has high dispute/chargeback rate: ${(binChargebackRate * 100).toFixed(1)}%`;
  } else {
    reason = 'BIN chargeback rate is normal';
  }

  return {
    ruleId: 'RULE-CB-BIN-RISK',
    ruleName: 'BIN Chargeback Risk Rule',
    triggered,
    score,
    reason
  };
}
