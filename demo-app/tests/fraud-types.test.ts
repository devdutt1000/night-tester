import { describe, it, expect } from 'vitest';
import {
  calculateRiskLevel,
  determineAction,
  validateTransactionContext,
  type TransactionContext,
  type RiskLevel,
} from '../src/fraud-types.js';

describe('fraud-types', () => {
  describe('calculateRiskLevel', () => {
    it('returns LOW for score < 20', () => {
      expect(calculateRiskLevel(0)).toBe('LOW');
      expect(calculateRiskLevel(19)).toBe('LOW');
    });

    it('returns MEDIUM for score 20-49', () => {
      expect(calculateRiskLevel(20)).toBe('MEDIUM');
      expect(calculateRiskLevel(49)).toBe('MEDIUM');
    });

    it('returns HIGH for score 50-79', () => {
      expect(calculateRiskLevel(50)).toBe('HIGH');
      expect(calculateRiskLevel(79)).toBe('HIGH');
    });

    it('returns CRITICAL for score >= 80', () => {
      expect(calculateRiskLevel(80)).toBe('CRITICAL');
      expect(calculateRiskLevel(100)).toBe('CRITICAL');
    });
  });

  describe('determineAction', () => {
    it('returns ALLOW for LOW risk', () => {
      expect(determineAction('LOW')).toBe('ALLOW');
    });

    it('returns ALLOW for MEDIUM risk', () => {
      expect(determineAction('MEDIUM')).toBe('ALLOW');
    });

    it('returns REVIEW for HIGH risk', () => {
      expect(determineAction('HIGH')).toBe('REVIEW');
    });

    it('returns BLOCK for CRITICAL risk', () => {
      expect(determineAction('CRITICAL')).toBe('BLOCK');
    });

    it('returns REVIEW for unknown risk level', () => {
      // @ts-expect-error testing runtime fallback
      expect(determineAction('UNKNOWN')).toBe('REVIEW');
    });
  });

  describe('validateTransactionContext', () => {
    const validContext: TransactionContext = {
      transactionId: 'tx-123',
      userId: 'user-1',
      amount: 100,
      currency: 'USD',
      ipAddress: '127.0.0.1',
      deviceFingerprint: 'dev-1',
      billingCountry: 'US',
      shippingCountry: 'US',
      cardBin: '123456',
      timestamp: '2023-01-01T00:00:00Z',
      merchantId: 'm-1',
    };

    it('passes for a valid context', () => {
      expect(() => validateTransactionContext(validContext)).not.toThrow();
    });

    it('throws for empty transactionId', () => {
      expect(() =>
        validateTransactionContext({ ...validContext, transactionId: '' })
      ).toThrow('Invalid transactionId: must be a non-empty string');
      expect(() =>
        validateTransactionContext({ ...validContext, transactionId: '   ' })
      ).toThrow('Invalid transactionId: must be a non-empty string');
    });

    it('throws for invalid amount', () => {
      expect(() =>
        validateTransactionContext({ ...validContext, amount: 0 })
      ).toThrow('Invalid amount: must be greater than zero');
      expect(() =>
        validateTransactionContext({ ...validContext, amount: -10 })
      ).toThrow('Invalid amount: must be greater than zero');
    });

    it('throws for invalid currency', () => {
      expect(() =>
        validateTransactionContext({ ...validContext, currency: 'US' })
      ).toThrow('Invalid currency: must be a 3-character ISO code');
      expect(() =>
        validateTransactionContext({ ...validContext, currency: 'USDT' })
      ).toThrow('Invalid currency: must be a 3-character ISO code');
    });
  });
});
