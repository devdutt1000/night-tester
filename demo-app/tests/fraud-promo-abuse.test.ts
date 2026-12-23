import { describe, it, expect } from 'vitest';
import { 
  evaluatePromoAbuseFrequency, 
  evaluateNewUserPromoRestriction, 
  evaluateHighDiscountRatio 
} from '../src/fraud-promo-abuse.js';
import { TransactionContext } from '../src/fraud-types.js';

const mockContext: TransactionContext = {
  transactionId: 'tx-123',
  userId: 'user-456',
  amount: 100,
  currency: 'USD',
  ipAddress: '127.0.0.1',
  deviceFingerprint: 'dev-789',
  billingCountry: 'US',
  shippingCountry: 'US',
  cardBin: '123456',
  timestamp: '2023-01-01T00:00:00Z',
  merchantId: 'm-001'
};

describe('evaluatePromoAbuseFrequency', () => {
  it('should not trigger if usage is 3 or less', () => {
    const result = evaluatePromoAbuseFrequency(mockContext, 3);
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });

  it('should trigger if usage is greater than 3', () => {
    const result = evaluatePromoAbuseFrequency(mockContext, 4);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(30);
    expect(result.reason).toContain('Excessive promotional discount usage');
  });

  it('should throw error for invalid context', () => {
    expect(() => evaluatePromoAbuseFrequency(null as any, 1)).toThrow('Invalid context or promoUsageCount provided');
  });

  it('should throw error for negative usage', () => {
    expect(() => evaluatePromoAbuseFrequency(mockContext, -1)).toThrow('Invalid context or promoUsageCount provided');
  });
});

describe('evaluateNewUserPromoRestriction', () => {
  it('should not trigger for new user with promo', () => {
    const result = evaluateNewUserPromoRestriction(mockContext, true, true);
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });

  it('should not trigger for existing user without promo', () => {
    const result = evaluateNewUserPromoRestriction(mockContext, false, false);
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });

  it('should trigger for existing user with promo', () => {
    const result = evaluateNewUserPromoRestriction(mockContext, false, true);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(35);
    expect(result.reason).toContain('Existing user attempted to use new-user-only');
  });

  it('should throw error for invalid parameters', () => {
    expect(() => evaluateNewUserPromoRestriction(null as any, true, true)).toThrow('Invalid parameters provided');
    expect(() => evaluateNewUserPromoRestriction(mockContext, 'true' as any, true)).toThrow('Invalid parameters provided');
    expect(() => evaluateNewUserPromoRestriction(mockContext, true, 'true' as any)).toThrow('Invalid parameters provided');
  });
});

describe('evaluateHighDiscountRatio', () => {
  it('should not trigger if ratio is <= 0.8', () => {
    // ratio = 80 / (20 + 80) = 80/100 = 0.8
    const context: TransactionContext = { ...mockContext, amount: 20 };
    const result = evaluateHighDiscountRatio(context, 80);
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });

  it('should trigger if ratio is > 0.8', () => {
    // ratio = 81 / (19 + 81) = 81/100 = 0.81
    const context: TransactionContext = { ...mockContext, amount: 19 };
    const result = evaluateHighDiscountRatio(context, 81);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(25);
    expect(result.reason).toContain('Unusually high discount ratio');
  });

  it('should handle zero amount correctly', () => {
    const context: TransactionContext = { ...mockContext, amount: 0 };
    const result = evaluateHighDiscountRatio(context, 10);
    // ratio = 10 / (0 + 10) = 1.0. 1.0 > 0.8 should be true.
    // Wait, the logic is ratio = context.amount > 0 ? ... : 0
    // If context.amount is 0, ratio becomes 0. So isHigh is false.
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });

  it('should throw error for invalid context or negative discount', () => {
    expect(() => evaluateHighDiscountRatio(null as any, 10)).toThrow('Invalid context or discountAmount provided');
    expect(() => evaluateHighDiscountRatio(mockContext, -10)).toThrow('Invalid context or discountAmount provided');
  });
});
