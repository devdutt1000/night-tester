import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateProxyConnection(context: TransactionContext, isProxyDetected: boolean): FraudRuleResult {
  if (!context) {
    throw new Error('Invalid context provided to evaluateProxyConnection');
  }

  let score = 0;
  let reason = 'Connection is direct (no proxy/VPN)';

  if (isProxyDetected) {
    score = 35;
    reason = 'Connection identified via proxy or anonymous VPN network';
  }

  return {
    ruleId: 'RULE-NET-PROXY',
    ruleName: 'Proxy/VPN Detection Rule',
    triggered: isProxyDetected,
    score,
    reason
  };
}

export function evaluateTorNetwork(context: TransactionContext, isTor: boolean): FraudRuleResult {
  if (!context) {
    throw new Error('Invalid context provided to evaluateTorNetwork');
  }

  let score = 0;
  let reason = 'Connection is not via Tor network';

  if (isTor) {
    score = 80;
    reason = 'Connection routed through Tor exit node';
  }

  return {
    ruleId: 'RULE-NET-TOR',
    ruleName: 'Tor Network Exit Node Rule',
    triggered: isTor,
    score,
    reason
  };
}

export function evaluateHostingProviderIp(context: TransactionContext, isHostingProvider: boolean): FraudRuleResult {
  if (!context) {
    throw new Error('Invalid context provided to evaluateHostingProviderIp');
  }

  let score = 0;
  let reason = 'IP address belongs to residential/ISP range';

  if (isHostingProvider) {
    score = 40;
    reason = 'IP address originates from a datacenter or hosting provider';
  }

  return {
    ruleId: 'RULE-NET-HOSTING',
    ruleName: 'Hosting Provider IP Rule',
    triggered: isHostingProvider,
    score,
    reason
  };
}
