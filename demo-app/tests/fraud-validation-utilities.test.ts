import { describe, it, expect } from 'vitest';
import {
  evaluateSchemaValidationFailure,
  evaluateSanitizationStripping,
  evaluatePayloadSizeBoundary,
} from '../src/fraud-validation-utilities.js';
import { TransactionContext } from '../src/fraud-types.js';

const mockContext: TransactionContext = {
  transactionId: 'tx-123',
  userId: 'user-1',
  amount: 100,
  currency: 'USD',
  ipAddress: '127.0.0.1',
  deviceFingerprint: 'abc-123',
  billingCountry: 'US',
  shippingCountry: 'US',
  cardBin: '123456',
  timestamp: '2023-01-01T00:00:00Z',
  merchantId: 'm-1',
};

describe('fraud-validation-utilities', () => {
  describe('evaluateSchemaValidationFailure', () => {
    it('should throw an error if context is null/undefined', () => {
      expect(() => evaluateSchemaValidationFailure(null as any, 0)).toThrow('Invalid parameters provided');
    });

    it('should throw an error if validationErrorCount is negative', () => {
      expect(() => evaluateSchemaValidationFailure(mockContext, -1)).toThrow('Invalid parameters provided');
    });

    it('should return non-triggered result when error count is 0', () => {
      const result = evaluateSchemaValidationFailure(mockContext, 0);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.ruleId).toBe('RULE-VAL-SCHEMA');
    });

    it('should return triggered result when error count > 0', () => {
      const result = evaluateSchemaValidationFailure(mockContext, 5);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(40);
      expect(result.reason).toContain('5');
    });
  });

  describe('evaluateSanitizationStripping', () => {
    it('should throw an error if context is null/undefined', () => {
      expect(() => evaluateSanitizationStripping(null as any, 0)).toThrow('Invalid parameters provided');
    });

    it('should throw an error if sanitizedFieldCount is negative', () => {
      expect(() => evaluateSanitizationStripping(mockContext, -1)).toThrow('Invalid parameters provided');
    });

    it('should return non-triggered result when sanitizedFieldCount is 0', () => {
      const result = evaluateSanitizationStripping(mockContext, 0);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.ruleId).toBe('RULE-VAL-SANITIZE');
    });

    it('should return triggered result when sanitizedFieldCount > 0', () => {
      const result = evaluateSanitizationStripping(mockContext, 2);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(25);
      expect(result.reason).toContain('2');
    });
  });

  describe('evaluatePayloadSizeBoundary', () => {
    it('should throw an error if context is null/undefined', () => {
      expect(() => evaluatePayloadSizeBoundary(null as any, 0)).toThrow('Invalid parameters provided');
    });

    it('should throw an error if payloadBytes is negative', () => {
      expect(() => evaluatePayloadSizeBoundary(mockContext, -1)).toThrow('Invalid parameters provided');
    });

    it('should return non-triggered result when payloadBytes <= 65536', () => {
      const result = evaluatePayloadSizeBoundary(mockContext, 65536);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.ruleId).toBe('RULE-VAL-SIZE');
    });

    it('should return triggered result when payloadBytes > 65536', () => {
      const result = evaluatePayloadSizeBoundary(mockContext, 65537);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(30);
      expect(result.reason).toContain('65537');
    });
  });
});
