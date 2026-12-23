import { describe, it, expect } from 'vitest';
import {
  evaluateRuleDependencyCircularCheck,
  evaluateEngineExecutionTimeout,
  evaluateRuleVersionCompatibility,
} from '../src/fraud-rule-engine.js';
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
  merchantId: 'merchant-1'
};

describe('fraud-rule-engine', () => {
  describe('evaluateRuleDependencyCircularCheck', () => {
    it('should throw an error if context is invalid', () => {
      // @ts-expect-error testing invalid input
      expect(() => evaluateRuleDependencyCircularCheck(null, 1)).toThrow('Invalid parameters provided');
    });

    it('should throw an error if dependencyDepth is negative', () => {
      expect(() => evaluateRuleDependencyCircularCheck(mockContext, -1)).toThrow('Invalid parameters provided');
    });

    it('should not trigger for depth <= 10', () => {
      const result = evaluateRuleDependencyCircularCheck(mockContext, 5);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.ruleId).toBe('RULE-ENG-DEPTH');
    });

    it('should trigger for depth > 10', () => {
      const result = evaluateRuleDependencyCircularCheck(mockContext, 11);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(30);
      expect(result.reason).toContain('Excessive rule chain recursion depth: 11');
    });
  });

  describe('evaluateEngineExecutionTimeout', () => {
    it('should throw an error if context is invalid', () => {
      // @ts-expect-error testing invalid input
      expect(() => evaluateEngineExecutionTimeout(null, 100)).toThrow('Invalid parameters provided');
    });

    it('should throw an error if executionTimeMs is negative', () => {
      expect(() => evaluateEngineExecutionTimeout(mockContext, -1)).toThrow('Invalid parameters provided');
    });

    it('should not trigger for execution time <= 250', () => {
      const result = evaluateEngineExecutionTimeout(mockContext, 250);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.ruleId).toBe('RULE-ENG-TIMEOUT');
    });

    it('should trigger for execution time > 250', () => {
      const result = evaluateEngineExecutionTimeout(mockContext, 251);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(25);
      expect(result.reason).toContain('Rule evaluation latency exceeded budget: 251 ms');
    });
  });

  describe('evaluateRuleVersionCompatibility', () => {
    it('should throw an error if context is invalid', () => {
      // @ts-expect-error testing invalid input
      expect(() => evaluateRuleVersionCompatibility(null, 'v2.0')).toThrow('Invalid parameters provided');
    });

    it('should throw an error if ruleSchemaVersion is empty', () => {
      expect(() => evaluateRuleVersionCompatibility(mockContext, '')).toThrow('Invalid parameters provided');
    });

    it('should be compatible with v2', () => {
      const result = evaluateRuleVersionCompatibility(mockContext, 'v2.0');
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.ruleId).toBe('RULE-ENG-VERSION');
    });

    it('should be compatible with v3', () => {
      const result = evaluateRuleVersionCompatibility(mockContext, 'v3.1');
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
    });

    it('should be incompatible with unsupported version', () => {
      const result = evaluateRuleVersionCompatibility(mockContext, 'v1.0');
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(50);
      expect(result.reason).toContain('Incompatible rule schema version: v1.0');
    });
  });
});
