import { describe, it, expect } from 'vitest';
import { evaluateShippingSpeedRisk, evaluateDigitalItemRisk, evaluateAddressTypeRisk } from '../src/fraud-fulfillment-risk.js';
import { TransactionContext } from '../src/fraud-types.js';

describe('fraud-fulfillment-risk', () => {
  const mockContext: TransactionContext = {} as any;

  describe('evaluateShippingSpeedRisk', () => {
    it('should throw error for invalid arguments', () => {
      expect(() => evaluateShippingSpeedRisk(null as any, 'standard')).toThrow('Invalid context or shippingMethod provided');
      expect(() => evaluateShippingSpeedRisk(mockContext, null as any)).toThrow('Invalid context or shippingMethod provided');
    });

    it('should handle standard shipping speed', () => {
      const result = evaluateShippingSpeedRisk(mockContext, 'STANDARD');
      expect(result).toEqual({
        ruleId: 'RULE-FULF-SPEED',
        ruleName: 'Shipping Speed Risk Rule',
        triggered: false,
        score: 0,
        reason: 'Standard or economy shipping selected'
      });
    });

    it('should identify accelerated shipping methods', () => {
      const methods = ['OVERNIGHT', 'SAME_DAY', 'EXPRESS_FAST', 'some_OVERNIGHT_stuff'];
      for (const method of methods) {
        const result = evaluateShippingSpeedRisk(mockContext, method);
        expect(result.triggered).toBe(true);
        expect(result.score).toBe(25);
        expect(result.reason).toContain('Accelerated shipping method selected');
      }
    });
  });

  describe('evaluateDigitalItemRisk', () => {
    it('should throw error for invalid arguments', () => {
      expect(() => evaluateDigitalItemRisk(null as any, true, 100)).toThrow('Invalid parameters provided to evaluateDigitalItemRisk');
      expect(() => evaluateDigitalItemRisk(mockContext, null as any, 100)).toThrow('Invalid parameters provided to evaluateDigitalItemRisk');
    });

    it('should handle physical goods order', () => {
      const result = evaluateDigitalItemRisk(mockContext, false, 100);
      expect(result).toEqual({
        ruleId: 'RULE-FULF-DIGITAL',
        ruleName: 'Digital Item Delivery Risk Rule',
        triggered: false,
        score: 0,
        reason: 'Physical goods order'
      });
    });

    it('should handle low-value digital goods', () => {
      const result = evaluateDigitalItemRisk(mockContext, true, 100);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(20);
      expect(result.reason).toBe('Digital goods order');
    });

    it('should handle high-value digital goods', () => {
      const result = evaluateDigitalItemRisk(mockContext, true, 600);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(45);
      expect(result.reason).toBe('High-value digital goods/services order (high fraud risk)');
    });
  });

  describe('evaluateAddressTypeRisk', () => {
    it('should throw error for invalid context', () => {
      expect(() => evaluateAddressTypeRisk(null as any, true)).toThrow('Invalid context provided to evaluateAddressTypeRisk');
    });

    it('should handle standard address', () => {
      const result = evaluateAddressTypeRisk(mockContext, false);
      expect(result).toEqual({
        ruleId: 'RULE-FULF-ADDRESS-TYPE',
        ruleName: 'Freight Forwarder / PO Box Rule',
        triggered: false,
        score: 0,
        reason: 'Standard residential or commercial shipping address'
      });
    });

    it('should handle risky address type', () => {
      const result = evaluateAddressTypeRisk(mockContext, true);
      expect(result).toEqual({
        ruleId: 'RULE-FULF-ADDRESS-TYPE',
        ruleName: 'Freight Forwarder / PO Box Rule',
        triggered: true,
        score: 30,
        reason: 'Shipping address identified as PO Box or Freight Forwarder'
      });
    });
  });
});
