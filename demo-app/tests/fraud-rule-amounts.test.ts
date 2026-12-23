import { describe, it, expect } from 'vitest';
import {
  evaluateHighAmountRule,
  evaluateCurrencyRiskRule,
  evaluateMerchantRiskRule,
} from '../src/fraud-rule-amounts.js';
import { TransactionContext } from '../src/fraud-types.js';

describe('fraud-rule-amounts', () => {
  describe('evaluateHighAmountRule', () => {
    it('throws error if context is invalid', () => {
      // @ts-expect-error
      expect(() => evaluateHighAmountRule(null)).toThrow('Invalid context or amount provided');
      // @ts-expect-error
      expect(() => evaluateHighAmountRule({})).toThrow('Invalid context or amount provided');
    });

    it('returns triggered: true for amount > 10000', () => {
      const context: TransactionContext = { amount: 10001 } as any;
      const result = evaluateHighAmountRule(context);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(40);
      expect(result.reason).toContain('exceeds 10,000');
    });

    it('returns triggered: true for amount > 5000', () => {
      const context: TransactionContext = { amount: 5001 } as any;
      const result = evaluateHighAmountRule(context);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(25);
      expect(result.reason).toContain('exceeds 5,000');
    });

    it('returns triggered: false for amount <= 5000', () => {
      const context: TransactionContext = { amount: 5000 } as any;
      const result = evaluateHighAmountRule(context);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.reason).toBe('Amount within normal range');
    });
  });

  describe('evaluateCurrencyRiskRule', () => {
    it('throws error if context or currency is missing', () => {
      // @ts-expect-error
      expect(() => evaluateCurrencyRiskRule(null)).toThrow('Invalid context or currency provided');
      // @ts-expect-error
      expect(() => evaluateCurrencyRiskRule({})).toThrow('Invalid context or currency provided');
    });

    it('triggers for high risk currencies', () => {
      const context: TransactionContext = { currency: 'XXX' } as any;
      const result = evaluateCurrencyRiskRule(context);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(30);
      expect(result.reason).toContain('XXX');
    });

    it('does not trigger for standard currencies', () => {
      const context: TransactionContext = { currency: 'USD' } as any;
      const result = evaluateCurrencyRiskRule(context);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.reason).toBe('Currency is standard');
    });
  });

  describe('evaluateMerchantRiskRule', () => {
    it('throws error if context or merchantId is missing', () => {
      // @ts-expect-error
      expect(() => evaluateMerchantRiskRule(null)).toThrow('Invalid context or merchantId provided');
      // @ts-expect-error
      expect(() => evaluateMerchantRiskRule({})).toThrow('Invalid context or merchantId provided');
    });

    it('triggers for high risk merchant MERCH-HIGH-RISK-01', () => {
      const context: TransactionContext = { merchantId: 'MERCH-HIGH-RISK-01' } as any;
      const result = evaluateMerchantRiskRule(context);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(35);
    });

    it('triggers for suspicious merchant MERCH-SUSPICIOUS-02', () => {
      const context: TransactionContext = { merchantId: 'MERCH-SUSPICIOUS-02' } as any;
      const result = evaluateMerchantRiskRule(context);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(20);
    });

    it('does not trigger for safe merchant', () => {
      const context: TransactionContext = { merchantId: 'MERCH-SAFE' } as any;
      const result = evaluateMerchantRiskRule(context);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
    });

    it('handles test merchants', () => {
      const context: TransactionContext = { merchantId: 'TEST-123' } as any;
      const result = evaluateMerchantRiskRule(context);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.reason).toBe('Test merchant account');
    });
  });
});
