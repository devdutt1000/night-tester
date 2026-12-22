import { describe, it, expect } from 'vitest';
import {
  simulateDowngradeProration,
  adjustProrationForDiscounts,
  formatProrationDescription,
} from '../src/billing-proration-downgrade.js';
import { Subscription, BillingPlan } from '../src/billing-types.js';

describe('billing-proration-downgrade', () => {
  describe('simulateDowngradeProration', () => {
    const mockPlanHigh: BillingPlan = { id: 'high', name: 'High Plan', priceCents: 1000, interval: 'monthly' };
    const mockPlanLow: BillingPlan = { id: 'low', name: 'Low Plan', priceCents: 500, interval: 'monthly' };
    const mockSub: Subscription = { 
        id: 'sub-1', 
        customerId: 'cust-1', 
        planId: 'high', 
        status: 'active',
        currentPeriodStart: 1000,
        currentPeriodEnd: 2000
    };

    it('should throw if not a downgrade', () => {
      expect(() => simulateDowngradeProration(mockSub, mockPlanLow, mockPlanHigh, true)).toThrow('Not a downgrade');
    });

    it('should handle immediate downgrade', () => {
      const result = simulateDowngradeProration(mockSub, mockPlanHigh, mockPlanLow, true);
      expect(result).toEqual({
        applyNow: true,
        refundCents: 250, // (1000-500)/2
        scheduledPlanId: 'low',
      });
    });

    it('should handle scheduled downgrade', () => {
      const result = simulateDowngradeProration(mockSub, mockPlanHigh, mockPlanLow, false);
      expect(result).toEqual({
        applyNow: false,
        refundCents: 0,
        scheduledPlanId: 'low',
      });
    });
  });

  describe('adjustProrationForDiscounts', () => {
    it('should calculate discount correctly', () => {
      expect(adjustProrationForDiscounts(1000, 10)).toBe(900); // 1000 - 100
      expect(adjustProrationForDiscounts(1000, 0)).toBe(1000);
      expect(adjustProrationForDiscounts(1000, 100)).toBe(0);
    });

    it('should handle edge case where discount results in 0', () => {
      expect(adjustProrationForDiscounts(100, 100)).toBe(0);
    });

    it('should throw for invalid discount percentage', () => {
      expect(() => adjustProrationForDiscounts(100, -1)).toThrow('Invalid discount percentage');
      expect(() => adjustProrationForDiscounts(100, 101)).toThrow('Invalid discount percentage');
    });
  });

  describe('formatProrationDescription', () => {
    it('should format additional charge', () => {
      expect(formatProrationDescription(500)).toBe('Additional charge of $5.00 due to plan change');
    });

    it('should format credit', () => {
      expect(formatProrationDescription(-500)).toBe('Credit of $5.00 applied to account');
    });

    it('should format no charge', () => {
      expect(formatProrationDescription(0)).toBe('No charge difference for this plan change');
    });
  });
});
