import { describe, it, expect } from 'vitest';
import { evaluateTokenReuseCount, evaluateExpiredTokenAttempt, evaluateTokenDeviceMismatch } from '../src/fraud-tokenization.js';
import { TransactionContext } from '../src/fraud-types.js';

const mockContext: TransactionContext = {
  transactionId: 'tx-123',
  userId: 'user-1',
  amount: 100,
  currency: 'USD',
  ipAddress: '192.168.1.1',
  deviceFingerprint: 'device-abc',
  billingCountry: 'US',
  shippingCountry: 'US',
  cardBin: '123456',
  timestamp: '2023-01-01T00:00:00Z',
  merchantId: 'm-1'
};

describe('fraud-tokenization', () => {
  describe('evaluateTokenReuseCount', () => {
    it('should throw error for invalid parameters', () => {
      expect(() => evaluateTokenReuseCount(null as any, 5)).toThrow('Invalid parameters provided');
      expect(() => evaluateTokenReuseCount(mockContext, -1)).toThrow('Invalid parameters provided');
    });

    it('should not trigger if reuse count is <= 10', () => {
      const result = evaluateTokenReuseCount(mockContext, 10);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
    });

    it('should trigger if reuse count is > 10', () => {
      const result = evaluateTokenReuseCount(mockContext, 11);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(40);
      expect(result.reason).toContain('11 times');
    });
  });

  describe('evaluateExpiredTokenAttempt', () => {
    it('should throw error for invalid parameters', () => {
      expect(() => evaluateExpiredTokenAttempt(null as any, true)).toThrow('Invalid parameters provided');
      expect(() => evaluateExpiredTokenAttempt(mockContext, 'true' as any)).toThrow('Invalid parameters provided');
    });

    it('should not trigger if token is active', () => {
      const result = evaluateExpiredTokenAttempt(mockContext, false);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
    });

    it('should trigger if token is expired', () => {
      const result = evaluateExpiredTokenAttempt(mockContext, true);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(50);
    });
  });

  describe('evaluateTokenDeviceMismatch', () => {
    it('should throw error for invalid parameters', () => {
      expect(() => evaluateTokenDeviceMismatch(null as any, 'device-xyz')).toThrow('Invalid parameters provided');
      expect(() => evaluateTokenDeviceMismatch(mockContext, '' as any)).toThrow('Invalid parameters provided');
    });

    it('should not trigger if device fingerprint matches', () => {
      const result = evaluateTokenDeviceMismatch(mockContext, 'device-abc');
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
    });

    it('should trigger if device fingerprint mismatches', () => {
      const result = evaluateTokenDeviceMismatch(mockContext, 'device-xyz');
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(35);
      expect(result.reason).toContain('different device fingerprint');
    });
  });
});
