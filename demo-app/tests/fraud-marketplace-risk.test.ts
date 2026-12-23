import { describe, it, expect } from 'vitest';
import {
  evaluateMarketplaceSellerRisk,
  evaluateP2pEscrowRisk,
  evaluateItemPriceOutlier,
} from '../src/fraud-marketplace-risk.js';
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
  timestamp: '2023-10-27T10:00:00Z',
  merchantId: 'merchant-1',
};

describe('evaluateMarketplaceSellerRisk', () => {
  it('should return triggered: false for low risk score', () => {
    const result = evaluateMarketplaceSellerRisk(mockContext, 30);
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });

  it('should return triggered: true for high risk score', () => {
    const result = evaluateMarketplaceSellerRisk(mockContext, 60);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(35);
    expect(result.reason).toContain('elevated risk score: 60');
  });

  it('should throw an error for invalid parameters', () => {
    expect(() => evaluateMarketplaceSellerRisk(null as any, 50)).toThrow('Invalid parameters provided');
    expect(() => evaluateMarketplaceSellerRisk(mockContext, -1)).toThrow('Invalid parameters provided');
    expect(() => evaluateMarketplaceSellerRisk(mockContext, 101)).toThrow('Invalid parameters provided');
  });
});

describe('evaluateP2pEscrowRisk', () => {
  it('should return triggered: false for standard escrow days', () => {
    const result = evaluateP2pEscrowRisk(mockContext, 7);
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });

  it('should return triggered: true for 0 escrow days', () => {
    const result = evaluateP2pEscrowRisk(mockContext, 0);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(25);
    expect(result.reason).toBe('Immediate escrow release requested for P2P transaction');
  });

  it('should throw an error for invalid parameters', () => {
    expect(() => evaluateP2pEscrowRisk(null as any, 7)).toThrow('Invalid parameters provided');
    expect(() => evaluateP2pEscrowRisk(mockContext, -1)).toThrow('Invalid parameters provided');
  });
});

describe('evaluateItemPriceOutlier', () => {
  it('should return triggered: false for normal price range', () => {
    const result = evaluateItemPriceOutlier(mockContext, 100);
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });

  it('should return triggered: true for low price ratio', () => {
    // context.amount = 100, median = 2000 => ratio 0.05
    const result = evaluateItemPriceOutlier(mockContext, 2000);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(40);
    expect(result.reason).toContain('Extreme price outlier');
  });

  it('should return triggered: true for high price ratio', () => {
    // context.amount = 100, median = 5 => ratio 20
    const result = evaluateItemPriceOutlier(mockContext, 5);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(40);
    expect(result.reason).toContain('Extreme price outlier');
  });

  it('should throw an error for invalid parameters', () => {
    expect(() => evaluateItemPriceOutlier(null as any, 100)).toThrow('Invalid parameters provided');
    expect(() => evaluateItemPriceOutlier(mockContext, 0)).toThrow('Invalid parameters provided');
    expect(() => evaluateItemPriceOutlier(mockContext, -10)).toThrow('Invalid parameters provided');
  });
});
