import { describe, it, expect } from 'vitest';
import {
  evaluateGiftCardLoadAmount,
  evaluateGiftCardDestinationMatch,
  evaluateBulkGiftCardOrder,
} from '../src/fraud-gift-card.js';
import { TransactionContext } from '../src/fraud-types.js';

const mockContext: TransactionContext = {
  userId: 'user123',
  transactionId: 'tx-001',
  amount: 100,
  currency: 'USD',
  ipAddress: '127.0.0.1',
  deviceFingerprint: 'device-123',
  billingCountry: 'US',
  shippingCountry: 'US',
  cardBin: '123456',
  timestamp: '2023-01-01T00:00:00Z',
  merchantId: 'merchant-123',
};

describe('evaluateGiftCardLoadAmount', () => {
  it('should throw error on invalid parameters', () => {
    // @ts-expect-error - testing invalid context
    expect(() => evaluateGiftCardLoadAmount(null, 100)).toThrow('Invalid parameters provided');
    expect(() => evaluateGiftCardLoadAmount(mockContext, -1)).toThrow('Invalid parameters provided');
  });

  it('should not trigger for normal amount', () => {
    const result = evaluateGiftCardLoadAmount(mockContext, 100);
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });

  it('should trigger for large amount', () => {
    const result = evaluateGiftCardLoadAmount(mockContext, 500);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(45);
    expect(result.reason).toContain('500');
  });
});

describe('evaluateGiftCardDestinationMatch', () => {
  it('should throw error on invalid parameters', () => {
    // @ts-expect-error - testing invalid context
    expect(() => evaluateGiftCardDestinationMatch(null, 'test@example.com')).toThrow('Invalid parameters provided');
    expect(() => evaluateGiftCardDestinationMatch(mockContext, '')).toThrow('Invalid parameters provided');
  });

  it('should not trigger when recipient matches userId', () => {
    const result = evaluateGiftCardDestinationMatch(mockContext, 'user123@example.com');
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });

  it('should trigger when recipient does not match userId', () => {
    const result = evaluateGiftCardDestinationMatch(mockContext, 'other@example.com');
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(20);
    expect(result.reason).toContain('third-party');
  });
});

describe('evaluateBulkGiftCardOrder', () => {
  it('should throw error on invalid parameters', () => {
    // @ts-expect-error - testing invalid context
    expect(() => evaluateBulkGiftCardOrder(null, 5)).toThrow('Invalid parameters provided');
    expect(() => evaluateBulkGiftCardOrder(mockContext, 0)).toThrow('Invalid parameters provided');
  });

  it('should not trigger for normal quantity', () => {
    const result = evaluateBulkGiftCardOrder(mockContext, 5);
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });

  it('should trigger for bulk quantity', () => {
    const result = evaluateBulkGiftCardOrder(mockContext, 6);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(50);
    expect(result.reason).toContain('6');
  });
});
