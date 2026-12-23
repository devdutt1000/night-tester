import { describe, it, expect } from 'vitest';
import { 
  evaluateWebhookSignatureVersion, 
  evaluateIdempotencyKeyDuplication, 
  evaluatePartnerConnectorHealth 
} from '../src/fraud-external-connectors.js';
import { TransactionContext } from '../src/fraud-types.js';

const baseContext: TransactionContext = {
  transactionId: 'tx-123',
  userId: 'user-123',
  amount: 100,
  currency: 'USD',
  timestamp: new Date()
};

describe('fraud-external-connectors', () => {
  describe('evaluateWebhookSignatureVersion', () => {
    it('returns supported for v1 and v2', () => {
      expect(evaluateWebhookSignatureVersion(baseContext, 'v1').triggered).toBe(false);
      expect(evaluateWebhookSignatureVersion(baseContext, 'v2').triggered).toBe(false);
    });

    it('returns triggered for unsupported versions', () => {
      const result = evaluateWebhookSignatureVersion(baseContext, 'v3');
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(35);
    });

    it('trims whitespace from version', () => {
      expect(evaluateWebhookSignatureVersion(baseContext, ' v1 ').triggered).toBe(false);
    });

    it('throws an error when context is missing', () => {
      // @ts-ignore
      expect(() => evaluateWebhookSignatureVersion(null, 'v1')).toThrow('Invalid parameters provided');
    });

    it('throws an error when signatureVersion is missing, null, undefined, or empty', () => {
      // @ts-ignore
      expect(() => evaluateWebhookSignatureVersion(baseContext, null)).toThrow();
      // @ts-ignore
      expect(() => evaluateWebhookSignatureVersion(baseContext, undefined)).toThrow();
      expect(() => evaluateWebhookSignatureVersion(baseContext, "")).toThrow();
    });

    it('returns triggered when signatureVersion is just whitespace', () => {
      const result = evaluateWebhookSignatureVersion(baseContext, "   ");
      expect(result.triggered).toBe(true);
    });
  });

  describe('evaluateIdempotencyKeyDuplication', () => {
    it('returns not triggered when key is unique', () => {
      const result = evaluateIdempotencyKeyDuplication(baseContext, false);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
    });

    it('returns triggered when key is reused', () => {
      const result = evaluateIdempotencyKeyDuplication(baseContext, true);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(20);
    });

    it('throws an error when parameters are invalid', () => {
      // @ts-ignore
      expect(() => evaluateIdempotencyKeyDuplication(null, true)).toThrow('Invalid parameters provided');
      // @ts-ignore
      expect(() => evaluateIdempotencyKeyDuplication(baseContext, 'not-a-boolean')).toThrow('Invalid parameters provided');
    });
  });

  describe('evaluatePartnerConnectorHealth', () => {
    it('returns not triggered for low error rates', () => {
      expect(evaluatePartnerConnectorHealth(baseContext, 0.05).triggered).toBe(false);
      expect(evaluatePartnerConnectorHealth(baseContext, 0.1).triggered).toBe(false);
    });

    it('returns triggered for high error rates', () => {
      const result = evaluatePartnerConnectorHealth(baseContext, 0.11);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(30);
    });

    it('throws an error for invalid error rates', () => {
      expect(() => evaluatePartnerConnectorHealth(baseContext, -0.1)).toThrow('Invalid parameters provided');
      expect(() => evaluatePartnerConnectorHealth(baseContext, 1.1)).toThrow('Invalid parameters provided');
    });
  });
});
