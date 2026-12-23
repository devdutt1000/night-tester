import { describe, it, expect } from 'vitest';
import { 
  evaluateProxyConnection, 
  evaluateTorNetwork, 
  evaluateHostingProviderIp 
} from '../src/fraud-network-checks.js';
import { TransactionContext } from '../src/fraud-types.js';

const mockContext: TransactionContext = {
  transactionId: 'TXN-123',
  userId: 'USER-1',
  amount: 100,
  currency: 'USD',
  ipAddress: '192.168.1.1',
  deviceFingerprint: 'df-1',
  billingCountry: 'US',
  shippingCountry: 'US',
  cardBin: '123456',
  timestamp: '2023-10-27T10:00:00Z',
  merchantId: 'M-1'
};

describe('evaluateProxyConnection', () => {
  it('should throw error if context is missing', () => {
    // @ts-expect-error Testing invalid input
    expect(() => evaluateProxyConnection(null, false)).toThrow('Invalid context provided to evaluateProxyConnection');
  });

  it('should return non-triggered result when no proxy detected', () => {
    const result = evaluateProxyConnection(mockContext, false);
    expect(result).toEqual({
      ruleId: 'RULE-NET-PROXY',
      ruleName: 'Proxy/VPN Detection Rule',
      triggered: false,
      score: 0,
      reason: 'Connection is direct (no proxy/VPN)'
    });
  });

  it('should return triggered result when proxy is detected', () => {
    const result = evaluateProxyConnection(mockContext, true);
    expect(result).toEqual({
      ruleId: 'RULE-NET-PROXY',
      ruleName: 'Proxy/VPN Detection Rule',
      triggered: true,
      score: 35,
      reason: 'Connection identified via proxy or anonymous VPN network'
    });
  });
});

describe('evaluateTorNetwork', () => {
  it('should throw error if context is missing', () => {
    // @ts-expect-error Testing invalid input
    expect(() => evaluateTorNetwork(null, false)).toThrow('Invalid context provided to evaluateTorNetwork');
  });

  it('should return non-triggered result when not on Tor', () => {
    const result = evaluateTorNetwork(mockContext, false);
    expect(result).toEqual({
      ruleId: 'RULE-NET-TOR',
      ruleName: 'Tor Network Exit Node Rule',
      triggered: false,
      score: 0,
      reason: 'Connection is not via Tor network'
    });
  });

  it('should return triggered result when Tor is detected', () => {
    const result = evaluateTorNetwork(mockContext, true);
    expect(result).toEqual({
      ruleId: 'RULE-NET-TOR',
      ruleName: 'Tor Network Exit Node Rule',
      triggered: true,
      score: 80,
      reason: 'Connection routed through Tor exit node'
    });
  });
});

describe('evaluateHostingProviderIp', () => {
  it('should throw error if context is missing', () => {
    // @ts-expect-error Testing invalid input
    expect(() => evaluateHostingProviderIp(null, false)).toThrow('Invalid context provided to evaluateHostingProviderIp');
  });

  it('should return non-triggered result when not a hosting provider', () => {
    const result = evaluateHostingProviderIp(mockContext, false);
    expect(result).toEqual({
      ruleId: 'RULE-NET-HOSTING',
      ruleName: 'Hosting Provider IP Rule',
      triggered: false,
      score: 0,
      reason: 'IP address belongs to residential/ISP range'
    });
  });

  it('should return triggered result when hosting provider detected', () => {
    const result = evaluateHostingProviderIp(mockContext, true);
    expect(result).toEqual({
      ruleId: 'RULE-NET-HOSTING',
      ruleName: 'Hosting Provider IP Rule',
      triggered: true,
      score: 40,
      reason: 'IP address originates from a datacenter or hosting provider'
    });
  });
});
