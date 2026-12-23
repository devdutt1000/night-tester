import { describe, it, expect } from 'vitest';
import {
  evaluateWebhookDeliveryFailure,
  evaluateApiKeyIPRestriction,
  evaluateApiRateLimitBreach
} from '../src/fraud-integration-security.js';
import { TransactionContext } from '../src/fraud-types.js';

const mockContext: TransactionContext = {
  transactionId: 'test-tx-123',
  userId: 'test-user-123',
  amount: 100,
  currency: 'USD',
  ipAddress: '127.0.0.1',
  deviceFingerprint: 'device-123',
  billingCountry: 'US',
  shippingCountry: 'US',
  cardBin: '123456',
  timestamp: '2026-12-23T12:00:00Z',
  merchantId: 'merchant-123'
};

describe('fraud-integration-security', () => {
  describe('evaluateWebhookDeliveryFailure', () => {
    it('should throw error for invalid parameters', () => {
      // @ts-expect-error
      expect(() => evaluateWebhookDeliveryFailure(null, 1)).toThrow('Invalid parameters provided');
      expect(() => evaluateWebhookDeliveryFailure(mockContext, -1)).toThrow('Invalid parameters provided');
    });

    it('should return not triggered when failureCount is 3 or less', () => {
      const result = evaluateWebhookDeliveryFailure(mockContext, 3);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.reason).toBe('Webhook delivery history clean');
    });

    it('should return triggered when failureCount is greater than 3', () => {
      const result = evaluateWebhookDeliveryFailure(mockContext, 4);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(25);
      expect(result.reason).toContain('Multiple webhook endpoint delivery failures: 4');
    });
  });

  describe('evaluateApiKeyIPRestriction', () => {
    it('should throw error for invalid parameters', () => {
      // @ts-expect-error
      expect(() => evaluateApiKeyIPRestriction(null, true)).toThrow('Invalid parameters provided');
      // @ts-expect-error
      expect(() => evaluateApiKeyIPRestriction(mockContext, 'true')).toThrow('Invalid parameters provided');
    });

    it('should return not triggered when IP is valid', () => {
      const result = evaluateApiKeyIPRestriction(mockContext, true);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.reason).toBe('API key request originates from authorized IP range');
    });

    it('should return triggered when IP is invalid', () => {
      const result = evaluateApiKeyIPRestriction(mockContext, false);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(60);
      expect(result.reason).toBe('API key used from an unauthorized IP address');
    });
  });

  describe('evaluateApiRateLimitBreach', () => {
    it('should throw error for invalid parameters', () => {
      // @ts-expect-error
      expect(() => evaluateApiRateLimitBreach(null, 50)).toThrow('Invalid parameters provided');
      expect(() => evaluateApiRateLimitBreach(mockContext, -10)).toThrow('Invalid parameters provided');
    });

    it('should return not triggered when requests per minute is 100 or less', () => {
      const result = evaluateApiRateLimitBreach(mockContext, 100);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.reason).toBe('API request rate within limits');
    });

    it('should return triggered when requests per minute is greater than 100', () => {
      const result = evaluateApiRateLimitBreach(mockContext, 101);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(40);
      expect(result.reason).toContain('API rate limit exceeded: 101 rpm');
    });
  });
});
