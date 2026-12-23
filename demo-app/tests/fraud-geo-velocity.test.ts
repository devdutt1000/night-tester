import { describe, it, expect } from 'vitest';
import { evaluateGeoDistance, evaluateImpossibleTravel, evaluateCountryRiskRating } from '../src/fraud-geo-velocity.js';
import { TransactionContext } from '../src/fraud-types.js';

const mockContext: TransactionContext = {
  transactionId: 'tx-123',
  userId: 'user-1',
  amount: 100,
  currency: 'USD',
  ipAddress: '1.2.3.4',
  deviceFingerprint: 'abc',
  billingCountry: 'US',
  shippingCountry: 'US',
  cardBin: '123456',
  timestamp: new Date().toISOString(),
  merchantId: 'm1'
};

describe('fraud-geo-velocity', () => {
  describe('evaluateGeoDistance', () => {
    it('throws error for invalid parameters', () => {
      expect(() => evaluateGeoDistance(null as any, 10)).toThrow('Invalid context or distanceKm provided');
      expect(() => evaluateGeoDistance(mockContext, -1)).toThrow('Invalid context or distanceKm provided');
    });

    it('returns low risk for close distance', () => {
      const result = evaluateGeoDistance(mockContext, 100);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.reason).toBe('IP location close to billing address');
    });

    it('returns moderate risk for > 500km', () => {
      const result = evaluateGeoDistance(mockContext, 600);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(25);
      expect(result.reason).toContain('Moderate distance');
    });

    it('returns high risk for > 1000km', () => {
      const result = evaluateGeoDistance(mockContext, 1100);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(45);
      expect(result.reason).toContain('Extreme distance');
    });
  });

  describe('evaluateImpossibleTravel', () => {
    it('throws error for invalid parameters', () => {
      expect(() => evaluateImpossibleTravel(null as any, 1, 10)).toThrow('Invalid parameters provided to evaluateImpossibleTravel');
      expect(() => evaluateImpossibleTravel(mockContext, -1, 10)).toThrow('Invalid parameters provided to evaluateImpossibleTravel');
      expect(() => evaluateImpossibleTravel(mockContext, 1, -1)).toThrow('Invalid parameters provided to evaluateImpossibleTravel');
    });

    it('returns normal for low speed', () => {
      const result = evaluateImpossibleTravel(mockContext, 2, 100);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.reason).toBe('Travel speed is physically possible');
    });

    it('returns high risk for impossible speed (> 900 km/h)', () => {
      const result = evaluateImpossibleTravel(mockContext, 1, 1000);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(70);
      expect(result.reason).toContain('Impossible travel detected');
    });

    it('returns high risk for simultaneous transactions > 100km', () => {
      const result = evaluateImpossibleTravel(mockContext, 0, 150);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(60);
      expect(result.reason).toBe('Simultaneous transactions in distant locations');
    });

    it('returns normal for simultaneous transactions <= 100km', () => {
      const result = evaluateImpossibleTravel(mockContext, 0, 50);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.reason).toBe('Travel parameters normal');
    });
  });

  describe('evaluateCountryRiskRating', () => {
    it('throws error for invalid parameters', () => {
      expect(() => evaluateCountryRiskRating(null as any, 'US')).toThrow('Invalid context or countryCode provided');
      expect(() => evaluateCountryRiskRating(mockContext, '')).toThrow('Invalid context or countryCode provided');
    });

    it('returns low risk for standard country', () => {
      const result = evaluateCountryRiskRating(mockContext, 'US');
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.reason).toBe('Country risk rating is standard');
    });

    it('returns high risk for high risk country (e.g., XX)', () => {
      const result = evaluateCountryRiskRating(mockContext, 'XX');
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(40);
      expect(result.reason).toBe('Country XX has high fraud prevalence');
    });

    it('is case-insensitive for country codes', () => {
      const result = evaluateCountryRiskRating(mockContext, 'yy');
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(40);
      expect(result.reason).toBe('Country YY has high fraud prevalence');
    });
  });
});
