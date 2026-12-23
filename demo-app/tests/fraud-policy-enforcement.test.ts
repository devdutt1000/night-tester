import { describe, it, expect } from 'vitest';
import { evaluateCountryBlocklist, evaluateMerchantPolicyOverride, evaluateExemptionCriteria } from '../src/fraud-policy-enforcement.js';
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
  merchantId: 'm-1'
};

describe('fraud-policy-enforcement', () => {
  describe('evaluateCountryBlocklist', () => {
    it('should return triggered: false for non-blocked country', () => {
      const result = evaluateCountryBlocklist(mockContext, ['CA', 'MX']);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
    });

    it('should return triggered: true for blocked country', () => {
      const result = evaluateCountryBlocklist(mockContext, ['US', 'CA']);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(100);
      expect(result.reason).toContain('US');
    });

    it('should be case-insensitive', () => {
      const result = evaluateCountryBlocklist(mockContext, ['us']);
      expect(result.triggered).toBe(true);
    });

    it('should throw error for invalid parameters', () => {
      expect(() => evaluateCountryBlocklist(null as any, ['US'])).toThrow('Invalid parameters provided');
      expect(() => evaluateCountryBlocklist(mockContext, null as any)).toThrow('Invalid parameters provided');
      expect(() => evaluateCountryBlocklist(mockContext, 'not-an-array' as any)).toThrow('Invalid parameters provided');
    });
  });

  describe('evaluateMerchantPolicyOverride', () => {
    it('should return triggered: false and score 0 when overrideAllowed is false', () => {
      const result = evaluateMerchantPolicyOverride(mockContext, false);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.reason).toBe('Standard policy enforcement');
    });

    it('should return triggered: true and score -30 when overrideAllowed is true', () => {
      const result = evaluateMerchantPolicyOverride(mockContext, true);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(-30);
      expect(result.reason).toBe('Merchant policy override whitelist applied');
    });

    it('should throw error for invalid parameters', () => {
      expect(() => evaluateMerchantPolicyOverride(null as any, true)).toThrow('Invalid parameters provided');
      expect(() => evaluateMerchantPolicyOverride(mockContext, 'true' as any)).toThrow('Invalid parameters provided');
    });
  });

  describe('evaluateExemptionCriteria', () => {
    it('should return triggered: false and score 0 when isExemptCategory is false', () => {
      const result = evaluateExemptionCriteria(mockContext, false);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.reason).toBe('Standard transaction policy applies');
    });

    it('should return triggered: true and score -25 when isExemptCategory is true', () => {
      const result = evaluateExemptionCriteria(mockContext, true);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(-25);
      expect(result.reason).toBe('Transaction qualifies for regulatory PSD2 / SCA exemption');
    });

    it('should throw error for invalid parameters', () => {
      expect(() => evaluateExemptionCriteria(null as any, true)).toThrow('Invalid parameters provided');
      expect(() => evaluateExemptionCriteria(mockContext, null as any)).toThrow('Invalid parameters provided');
    });
  });
});
