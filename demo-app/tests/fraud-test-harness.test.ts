import { describe, it, expect } from 'vitest';
import {
  evaluateTestHarnessAssertion,
  evaluateMockGatewayResponse,
  evaluateSimulationWatermark
} from '../src/fraud-test-harness.js';
import { TransactionContext } from '../src/fraud-types.js';

const mockContext: TransactionContext = {
  transactionId: 'test-tx-123',
  userId: 'user-1',
  amount: 100,
  currency: 'USD',
  ipAddress: '127.0.0.1',
  deviceFingerprint: 'device-1',
  billingCountry: 'US',
  shippingCountry: 'US',
  cardBin: '123456',
  timestamp: '2023-01-01T00:00:00Z',
  merchantId: 'merchant-1'
};

describe('evaluateTestHarnessAssertion', () => {
  it('should return triggered false when isTestMode is false', () => {
    const result = evaluateTestHarnessAssertion(mockContext, false);
    expect(result.triggered).toBe(false);
    expect(result.ruleId).toBe('RULE-TEST-HARNESS');
    expect(result.score).toBe(0);
  });

  it('should return triggered true when isTestMode is true', () => {
    const result = evaluateTestHarnessAssertion(mockContext, true);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(0);
  });

  it('should throw error on invalid parameters', () => {
    // @ts-expect-error Testing invalid input
    expect(() => evaluateTestHarnessAssertion(null, true)).toThrow('Invalid parameters provided');
    // @ts-expect-error Testing invalid input
    expect(() => evaluateTestHarnessAssertion(mockContext, 'not-a-boolean')).toThrow('Invalid parameters provided');
  });
});

describe('evaluateMockGatewayResponse', () => {
  it('should return triggered false for status code < 400', () => {
    const result = evaluateMockGatewayResponse(mockContext, 200);
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });

  it('should return triggered true and score 50 for status code >= 400', () => {
    const result = evaluateMockGatewayResponse(mockContext, 400);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(50);
  });

  it('should throw error for out-of-range status codes', () => {
    expect(() => evaluateMockGatewayResponse(mockContext, 99)).toThrow('Invalid parameters provided');
    expect(() => evaluateMockGatewayResponse(mockContext, 600)).toThrow('Invalid parameters provided');
  });

  it('should throw error on invalid context', () => {
    // @ts-expect-error Testing invalid input
    expect(() => evaluateMockGatewayResponse(null, 200)).toThrow('Invalid parameters provided');
  });
});

describe('evaluateSimulationWatermark', () => {
  it('should return triggered true for SIMULATION tag', () => {
    const result = evaluateSimulationWatermark(mockContext, 'simulation');
    expect(result.triggered).toBe(true);
  });

  it('should return triggered true for SANDBOX tag', () => {
    const result = evaluateSimulationWatermark(mockContext, 'SANDBOX');
    expect(result.triggered).toBe(true);
  });

  it('should return triggered false for other tags', () => {
    const result = evaluateSimulationWatermark(mockContext, 'PRODUCTION');
    expect(result.triggered).toBe(false);
  });

  it('should throw error for empty watermark tag', () => {
    expect(() => evaluateSimulationWatermark(mockContext, '')).toThrow('Invalid parameters provided');
    expect(() => evaluateSimulationWatermark(mockContext, null as any)).toThrow('Invalid parameters provided');
  });
});
