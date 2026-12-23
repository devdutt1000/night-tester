import { describe, it, expect } from 'vitest';
import { evaluateCvvMatch, evaluateAvsResult, evaluatePaymentMethodType } from '../src/fraud-payment-validation.js';
import { TransactionContext } from '../src/fraud-types.js';

const mockContext = {} as TransactionContext;

describe('fraud-payment-validation', () => {
  describe('evaluateCvvMatch', () => {
    it('should throw error if context or cvvResult is missing', () => {
      expect(() => evaluateCvvMatch(null as any, 'M')).toThrow('Invalid context or cvvResult provided to evaluateCvvMatch');
      expect(() => evaluateCvvMatch(mockContext, null as any)).toThrow('Invalid context or cvvResult provided to evaluateCvvMatch');
    });

    it('should return score 0 for "M"', () => {
      const result = evaluateCvvMatch(mockContext, 'M');
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
    });

    it('should return score 45 for "N"', () => {
      const result = evaluateCvvMatch(mockContext, 'N');
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(45);
    });

    it('should return score 20 for "P" or "S"', () => {
      expect(evaluateCvvMatch(mockContext, 'P').score).toBe(20);
      expect(evaluateCvvMatch(mockContext, 'S').score).toBe(20);
    });

    it('should return score 15 for unknown code', () => {
      const result = evaluateCvvMatch(mockContext, 'X');
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(15);
    });
  });

  describe('evaluateAvsResult', () => {
    it('should throw error if context or avsCode is missing', () => {
      expect(() => evaluateAvsResult(null as any, 'Y')).toThrow('Invalid context or avsCode provided to evaluateAvsResult');
      expect(() => evaluateAvsResult(mockContext, null as any)).toThrow('Invalid context or avsCode provided to evaluateAvsResult');
    });

    it('should return score 0 for "Y" or "M"', () => {
      expect(evaluateAvsResult(mockContext, 'Y').score).toBe(0);
      expect(evaluateAvsResult(mockContext, 'M').score).toBe(0);
    });

    it('should return score 15 for "A" or "Z"', () => {
      expect(evaluateAvsResult(mockContext, 'A').score).toBe(15);
      expect(evaluateAvsResult(mockContext, 'Z').score).toBe(15);
    });

    it('should return score 35 for "N" or "U"', () => {
      expect(evaluateAvsResult(mockContext, 'N').score).toBe(35);
      expect(evaluateAvsResult(mockContext, 'U').score).toBe(35);
    });

    it('should return score 20 for unknown code', () => {
      const result = evaluateAvsResult(mockContext, 'X');
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(20);
    });
  });

  describe('evaluatePaymentMethodType', () => {
    it('should throw error if context or paymentType is missing', () => {
      expect(() => evaluatePaymentMethodType(null as any, 'CREDIT_CARD')).toThrow('Invalid context or paymentType provided');
      expect(() => evaluatePaymentMethodType(mockContext, null as any)).toThrow('Invalid context or paymentType provided');
    });

    it('should return score 0 for "CREDIT_CARD" or "DEBIT_CARD"', () => {
      expect(evaluatePaymentMethodType(mockContext, 'CREDIT_CARD').score).toBe(0);
      expect(evaluatePaymentMethodType(mockContext, 'DEBIT_CARD').score).toBe(0);
    });

    it('should return score 40 for "CRYPTOCURRENCY" or "GIFT_CARD"', () => {
      expect(evaluatePaymentMethodType(mockContext, 'CRYPTOCURRENCY').score).toBe(40);
      expect(evaluatePaymentMethodType(mockContext, 'GIFT_CARD').score).toBe(40);
    });

    it('should return score 50 for "ANONYMOUS_WALLET"', () => {
      expect(evaluatePaymentMethodType(mockContext, 'ANONYMOUS_WALLET').score).toBe(50);
    });

    it('should return score 10 for unknown types', () => {
      const result = evaluatePaymentMethodType(mockContext, 'UNKNOWN');
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(10);
    });
  });
});
