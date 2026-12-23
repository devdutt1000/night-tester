import { describe, it, expect } from 'vitest';
import { evaluateRefundFrequency, evaluateRefundAmountRatio, evaluateImmediateRefundAttempt } from '../src/fraud-refund-abuse.js';
import { TransactionContext } from '../src/fraud-types.js';

const mockContext: TransactionContext = {
  transactionId: 'tx-123',
  userId: 'user-1',
  amount: 100,
  currency: 'USD',
  ipAddress: '127.0.0.1',
  deviceFingerprint: 'device-1',
  billingCountry: 'US',
  shippingCountry: 'US',
  cardBin: '123456',
  timestamp: '2023-01-01T00:00:00Z',
  merchantId: 'm-1'
};

describe('evaluateRefundFrequency', () => {
  it('should throw an error if context is invalid', () => {
    // @ts-expect-error
    expect(() => evaluateRefundFrequency(null, 1)).toThrow();
  });

  it('should throw an error if refundCount is negative', () => {
    expect(() => evaluateRefundFrequency(mockContext, -1)).toThrow();
  });

  it('should not trigger if refundCount is 0', () => {
    const result = evaluateRefundFrequency(mockContext, 0);
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });

  it('should trigger low score if refundCount is 1', () => {
    const result = evaluateRefundFrequency(mockContext, 1);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(20);
  });

  it('should trigger high score if refundCount is 3', () => {
    const result = evaluateRefundFrequency(mockContext, 3);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(50);
  });
});

describe('evaluateRefundAmountRatio', () => {
  it('should throw an error if context is invalid', () => {
    // @ts-expect-error
    expect(() => evaluateRefundAmountRatio(null, 100)).toThrow();
  });

  it('should throw an error if totalRefundedAmount is negative', () => {
    expect(() => evaluateRefundAmountRatio(mockContext, -100)).toThrow();
  });

  it('should not trigger if totalRefundedAmount is <= 1000', () => {
    const result = evaluateRefundAmountRatio(mockContext, 1000);
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });

  it('should trigger if totalRefundedAmount is > 1000', () => {
    const result = evaluateRefundAmountRatio(mockContext, 1001);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(40);
  });
});

describe('evaluateImmediateRefundAttempt', () => {
  it('should throw an error if context is invalid', () => {
    // @ts-expect-error
    expect(() => evaluateImmediateRefundAttempt(null, 1)).toThrow();
  });

  it('should throw an error if daysSinceFirstPurchase is negative', () => {
    expect(() => evaluateImmediateRefundAttempt(mockContext, -1)).toThrow();
  });

  it('should not trigger if daysSinceFirstPurchase > 0', () => {
    const result = evaluateImmediateRefundAttempt(mockContext, 1);
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });

  it('should trigger if daysSinceFirstPurchase is 0', () => {
    const result = evaluateImmediateRefundAttempt(mockContext, 0);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(30);
  });
});
