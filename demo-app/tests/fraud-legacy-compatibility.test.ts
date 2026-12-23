import { describe, it, expect } from 'vitest';
import { TransactionContext } from '../src/fraud-types.js';
import {
  evaluateLegacySystemFallback,
  evaluateDeprecatedRuleDeprecation,
  evaluateLegacySchemaMigrationStatus,
} from '../src/fraud-legacy-compatibility.js';

describe('fraud-legacy-compatibility', () => {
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
    merchantId: 'merchant-1',
  };

  describe('evaluateLegacySystemFallback', () => {
    it('should return triggered: false when isLegacyFallbackActive is false', () => {
      const result = evaluateLegacySystemFallback(mockContext, false);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.ruleId).toBe('RULE-LEGACY-FALLBACK');
    });

    it('should return triggered: true when isLegacyFallbackActive is true', () => {
      const result = evaluateLegacySystemFallback(mockContext, true);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(15);
      expect(result.reason).toContain('Fallback to legacy rule engine');
    });

    it('should throw an error if context is invalid', () => {
      expect(() => evaluateLegacySystemFallback(null as any, true)).toThrow('Invalid parameters provided');
    });

    it('should throw an error if isLegacyFallbackActive is not a boolean', () => {
      expect(() => evaluateLegacySystemFallback(mockContext, 'true' as any)).toThrow('Invalid parameters provided');
    });
  });

  describe('evaluateDeprecatedRuleDeprecation', () => {
    it('should return triggered: false for active rules', () => {
      const result = evaluateDeprecatedRuleDeprecation(mockContext, 'ACTIVE-RULE');
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
    });

    it('should return triggered: true for deprecated rules starting with DEPRECATED-', () => {
      const result = evaluateDeprecatedRuleDeprecation(mockContext, 'DEPRECATED-TEST');
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(10);
      expect(result.reason).toContain('is deprecated');
    });

    it('should return triggered: true for rules containing OLD-', () => {
      const result = evaluateDeprecatedRuleDeprecation(mockContext, 'MY-OLD-RULE');
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(10);
    });

    it('should throw an error if context is missing', () => {
      expect(() => evaluateDeprecatedRuleDeprecation(null as any, 'RULE')).toThrow('Invalid parameters provided');
    });

    it('should throw an error if ruleCode is missing', () => {
      expect(() => evaluateDeprecatedRuleDeprecation(mockContext, '')).toThrow('Invalid parameters provided');
    });
  });

  describe('evaluateLegacySchemaMigrationStatus', () => {
    it('should return triggered: false when migrated', () => {
      const result = evaluateLegacySchemaMigrationStatus(mockContext, true);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
    });

    it('should return triggered: true when not migrated', () => {
      const result = evaluateLegacySchemaMigrationStatus(mockContext, false);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(20);
      expect(result.reason).toContain('requires legacy schema');
    });

    it('should throw an error if context is invalid', () => {
      expect(() => evaluateLegacySchemaMigrationStatus(null as any, true)).toThrow('Invalid parameters provided');
    });

    it('should throw an error if isMigrated is not a boolean', () => {
      expect(() => evaluateLegacySchemaMigrationStatus(mockContext, 'true' as any)).toThrow('Invalid parameters provided');
    });
  });
});
