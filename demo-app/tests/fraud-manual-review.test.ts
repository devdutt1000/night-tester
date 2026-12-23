import { describe, it, expect } from 'vitest';
import {
  evaluateManualReviewQueueLoad,
  evaluateVipMerchantFastTrack,
  evaluateSlaBreachRisk,
} from '../src/fraud-manual-review.js';
import { TransactionContext } from '../src/fraud-types.js';

const mockContext: TransactionContext = {
  transactionId: 'txn-123',
  userId: 'user-456',
  amount: 100,
  currency: 'USD',
  ipAddress: '127.0.0.1',
  deviceFingerprint: 'dev-789',
  billingCountry: 'US',
  shippingCountry: 'US',
  cardBin: '123456',
  timestamp: '2026-12-23T12:00:00Z',
  merchantId: 'merch-000',
};

describe('fraud-manual-review', () => {
  describe('evaluateManualReviewQueueLoad', () => {
    it('should throw error if context is missing', () => {
      // @ts-expect-error testing runtime validation
      expect(() => evaluateManualReviewQueueLoad(null, 100)).toThrow('Invalid parameters provided');
    });

    it('should throw error if activeQueueSize is negative', () => {
      expect(() => evaluateManualReviewQueueLoad(mockContext, -1)).toThrow('Invalid parameters provided');
    });

    it('should return triggered: false for small queue size', () => {
      const result = evaluateManualReviewQueueLoad(mockContext, 500);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
    });

    it('should return triggered: true for large queue size', () => {
      const result = evaluateManualReviewQueueLoad(mockContext, 501);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(10);
      expect(result.reason).toContain('High manual review backlog size: 501 pending items');
    });
  });

  describe('evaluateVipMerchantFastTrack', () => {
    it('should throw error if context is missing', () => {
      // @ts-expect-error testing runtime validation
      expect(() => evaluateVipMerchantFastTrack(null, true)).toThrow('Invalid parameters provided');
    });

    it('should throw error if isVipMerchant is not boolean', () => {
      // @ts-expect-error testing runtime validation
      expect(() => evaluateVipMerchantFastTrack(mockContext, 'true')).toThrow('Invalid parameters provided');
    });

    it('should return score -20 if VIP', () => {
      const result = evaluateVipMerchantFastTrack(mockContext, true);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(-20);
    });

    it('should return score 0 if not VIP', () => {
      const result = evaluateVipMerchantFastTrack(mockContext, false);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
    });
  });

  describe('evaluateSlaBreachRisk', () => {
    it('should throw error if context is missing', () => {
      // @ts-expect-error testing runtime validation
      expect(() => evaluateSlaBreachRisk(null, 10)).toThrow('Invalid parameters provided');
    });

    it('should throw error if hoursInQueue is negative', () => {
      expect(() => evaluateSlaBreachRisk(mockContext, -1)).toThrow('Invalid parameters provided');
    });

    it('should return triggered: false if hours <= 24', () => {
      const result = evaluateSlaBreachRisk(mockContext, 24);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
    });

    it('should return triggered: true if hours > 24', () => {
      const result = evaluateSlaBreachRisk(mockContext, 25);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(15);
      expect(result.reason).toContain('Review item approaching SLA breach: 25 hours elapsed');
    });
  });
});
