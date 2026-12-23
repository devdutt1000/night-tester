import { describe, it, expect } from 'vitest';
import { 
  evaluateHighRiskCategoryMerchant, 
  evaluateMccBillingMismatch, 
  evaluateRestrictedGoodsCategory 
} from '../src/fraud-mcc-categorization.js';
import { TransactionContext } from '../src/fraud-types.js';

const mockContext: TransactionContext = {
  transactionId: 'tx-123',
  userId: 'user-1',
  amount: 100,
  currency: 'USD',
  ipAddress: '127.0.0.1',
  deviceFingerprint: 'device-id',
  billingCountry: 'US',
  shippingCountry: 'US',
  cardBin: '123456',
  timestamp: '2023-10-27T10:00:00Z',
  merchantId: 'M-12345'
};

describe('evaluateHighRiskCategoryMerchant', () => {
  it('should throw error if parameters are invalid', () => {
    // @ts-ignore
    expect(() => evaluateHighRiskCategoryMerchant(null, '7995')).toThrow('Invalid parameters provided');
    // @ts-ignore
    expect(() => evaluateHighRiskCategoryMerchant(mockContext, '')).toThrow('Invalid parameters provided');
  });

  it('should return triggered: true for high risk MCC codes', () => {
    const highRiskMccs = ['7995', '6051', '4829', '5967'];
    highRiskMccs.forEach(code => {
      const result = evaluateHighRiskCategoryMerchant(mockContext, code);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(40);
      expect(result.reason).toContain(code);
    });
  });

  it('should return triggered: false for standard MCC codes', () => {
    const result = evaluateHighRiskCategoryMerchant(mockContext, '1234');
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
    expect(result.reason).toBe('MCC category is standard');
  });
});

describe('evaluateMccBillingMismatch', () => {
  it('should throw error if parameters are invalid', () => {
    // @ts-ignore
    expect(() => evaluateMccBillingMismatch(null, 'M-')).toThrow('Invalid parameters provided');
    // @ts-ignore
    expect(() => evaluateMccBillingMismatch(mockContext, '')).toThrow('Invalid parameters provided');
  });

  it('should return triggered: false when merchantId matches prefix', () => {
    const result = evaluateMccBillingMismatch(mockContext, 'M-');
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });

  it('should return triggered: true when merchantId does not match prefix', () => {
    const result = evaluateMccBillingMismatch(mockContext, 'X-');
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(25);
    expect(result.reason).toContain('Merchant ID does not match expected category prefix');
  });
});

describe('evaluateRestrictedGoodsCategory', () => {
  it('should throw error if parameters are invalid', () => {
    // @ts-ignore
    expect(() => evaluateRestrictedGoodsCategory(null, 'WEAPONS')).toThrow('Invalid parameters provided');
    // @ts-ignore
    expect(() => evaluateRestrictedGoodsCategory(mockContext, '')).toThrow('Invalid parameters provided');
  });

  it('should return triggered: true for restricted categories', () => {
    const restricted = ['WEAPONS', 'PHARMACEUTICALS', 'ADULT', 'COUNTERFEIT'];
    restricted.forEach(category => {
      const result = evaluateRestrictedGoodsCategory(mockContext, category);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(60);
      expect(result.reason).toContain(category);
    });
  });

  it('should return triggered: false for allowed categories', () => {
    const result = evaluateRestrictedGoodsCategory(mockContext, 'CLOTHING');
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
    expect(result.reason).toBe('Product category is allowed');
  });
});
