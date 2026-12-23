import { describe, it, expect } from 'vitest';
import {
  evaluateWebhookEndpointRetryLimit,
  evaluateDeadLetterQueueDepth,
  evaluateDispatchTimeoutThreshold
} from '../src/fraud-webhook-dispatcher.js';
import type { TransactionContext } from '../src/fraud-types.js';

describe('fraud-webhook-dispatcher', () => {
  const mockContext: TransactionContext = {
    transactionId: 'tx-123',
    userId: 'user-456',
    amount: 100,
    currency: 'USD',
    ipAddress: '127.0.0.1',
    deviceFingerprint: 'fp-789',
    billingCountry: 'US',
    shippingCountry: 'US',
    cardBin: '411111',
    timestamp: '2026-12-23T00:00:00Z',
    merchantId: 'merch-001'
  };

  describe('evaluateWebhookEndpointRetryLimit', () => {
    it('should throw an error if context is missing or invalid', () => {
      expect(() => evaluateWebhookEndpointRetryLimit(null as unknown as TransactionContext, 0)).toThrow(
        'Invalid parameters provided'
      );
      expect(() => evaluateWebhookEndpointRetryLimit(undefined as unknown as TransactionContext, 0)).toThrow(
        'Invalid parameters provided'
      );
    });

    it('should throw an error if retryCount is negative', () => {
      expect(() => evaluateWebhookEndpointRetryLimit(mockContext, -1)).toThrow(
        'Invalid parameters provided'
      );
    });

    it('should return non-triggered result when retryCount is <= 5', () => {
      const result0 = evaluateWebhookEndpointRetryLimit(mockContext, 0);
      expect(result0).toEqual({
        ruleId: 'RULE-DISP-RETRY',
        ruleName: 'Webhook Dispatch Retry Limit Rule',
        triggered: false,
        score: 0,
        reason: 'Webhook retry count within normal parameters'
      });

      const result5 = evaluateWebhookEndpointRetryLimit(mockContext, 5);
      expect(result5).toEqual({
        ruleId: 'RULE-DISP-RETRY',
        ruleName: 'Webhook Dispatch Retry Limit Rule',
        triggered: false,
        score: 0,
        reason: 'Webhook retry count within normal parameters'
      });
    });

    it('should return triggered result when retryCount is > 5', () => {
      const result = evaluateWebhookEndpointRetryLimit(mockContext, 6);
      expect(result).toEqual({
        ruleId: 'RULE-DISP-RETRY',
        ruleName: 'Webhook Dispatch Retry Limit Rule',
        triggered: true,
        score: 25,
        reason: 'Webhook endpoint delivery exceeded retry attempts: 6'
      });
    });
  });

  describe('evaluateDeadLetterQueueDepth', () => {
    it('should throw an error if context is missing or invalid', () => {
      expect(() => evaluateDeadLetterQueueDepth(null as unknown as TransactionContext, 0)).toThrow(
        'Invalid parameters provided'
      );
      expect(() => evaluateDeadLetterQueueDepth(undefined as unknown as TransactionContext, 0)).toThrow(
        'Invalid parameters provided'
      );
    });

    it('should throw an error if dlqDepth is negative', () => {
      expect(() => evaluateDeadLetterQueueDepth(mockContext, -1)).toThrow(
        'Invalid parameters provided'
      );
    });

    it('should return non-triggered result when dlqDepth is <= 50', () => {
      const result0 = evaluateDeadLetterQueueDepth(mockContext, 0);
      expect(result0).toEqual({
        ruleId: 'RULE-DISP-DLQ',
        ruleName: 'Dead Letter Queue Accumulation Rule',
        triggered: false,
        score: 0,
        reason: 'Dead letter queue depth is low'
      });

      const result50 = evaluateDeadLetterQueueDepth(mockContext, 50);
      expect(result50).toEqual({
        ruleId: 'RULE-DISP-DLQ',
        ruleName: 'Dead Letter Queue Accumulation Rule',
        triggered: false,
        score: 0,
        reason: 'Dead letter queue depth is low'
      });
    });

    it('should return triggered result when dlqDepth is > 50', () => {
      const result = evaluateDeadLetterQueueDepth(mockContext, 51);
      expect(result).toEqual({
        ruleId: 'RULE-DISP-DLQ',
        ruleName: 'Dead Letter Queue Accumulation Rule',
        triggered: true,
        score: 40,
        reason: 'High dead letter queue accumulation: 51 undelivered events'
      });
    });
  });

  describe('evaluateDispatchTimeoutThreshold', () => {
    it('should throw an error if context is missing or invalid', () => {
      expect(() => evaluateDispatchTimeoutThreshold(null as unknown as TransactionContext, 0)).toThrow(
        'Invalid parameters provided'
      );
      expect(() => evaluateDispatchTimeoutThreshold(undefined as unknown as TransactionContext, 0)).toThrow(
        'Invalid parameters provided'
      );
    });

    it('should throw an error if responseTimeMs is negative', () => {
      expect(() => evaluateDispatchTimeoutThreshold(mockContext, -1)).toThrow(
        'Invalid parameters provided'
      );
    });

    it('should return non-triggered result when responseTimeMs is <= 5000', () => {
      const result0 = evaluateDispatchTimeoutThreshold(mockContext, 0);
      expect(result0).toEqual({
        ruleId: 'RULE-DISP-TIMEOUT',
        ruleName: 'Webhook Dispatch Latency Rule',
        triggered: false,
        score: 0,
        reason: 'Webhook endpoint responded within acceptable latency'
      });

      const result5000 = evaluateDispatchTimeoutThreshold(mockContext, 5000);
      expect(result5000).toEqual({
        ruleId: 'RULE-DISP-TIMEOUT',
        ruleName: 'Webhook Dispatch Latency Rule',
        triggered: false,
        score: 0,
        reason: 'Webhook endpoint responded within acceptable latency'
      });
    });

    it('should return triggered result when responseTimeMs is > 5000', () => {
      const result = evaluateDispatchTimeoutThreshold(mockContext, 5001);
      expect(result).toEqual({
        ruleId: 'RULE-DISP-TIMEOUT',
        ruleName: 'Webhook Dispatch Latency Rule',
        triggered: true,
        score: 20,
        reason: 'Webhook dispatch response time slow: 5001 ms'
      });
    });
  });
});
