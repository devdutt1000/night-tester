import { describe, it, expect } from 'vitest';
import { createCustomPlan, comparePlanPrices, isPlanUpgrade } from '../src/billing-plans-compare.js';
import { BillingPlan } from '../src/billing-types.js';

describe('billing-plans-compare', () => {
  const basePlanMonthly: BillingPlan = {
    id: 'plan-basic',
    name: 'Basic',
    priceCents: 1000,
    interval: 'monthly'
  };

  const basePlanYearly: BillingPlan = {
    id: 'plan-basic-yearly',
    name: 'Basic Yearly',
    priceCents: 10000,
    interval: 'yearly'
  };

  describe('createCustomPlan', () => {
    it('creates a custom plan correctly', () => {
      const custom = createCustomPlan(basePlanMonthly, 1500, 'custom');
      expect(custom).toEqual({
        id: 'plan-basic-custom',
        name: 'Basic (custom)',
        priceCents: 1500,
        interval: 'monthly'
      });
    });

    it('throws error for negative price', () => {
      expect(() => createCustomPlan(basePlanMonthly, -1, 'custom')).toThrow('Custom price cannot be negative');
    });

    it('throws error for empty suffix', () => {
      expect(() => createCustomPlan(basePlanMonthly, 1500, '')).toThrow('Suffix is required for custom plans');
    });
  });

  describe('comparePlanPrices', () => {
    it('compares prices for same interval', () => {
      const planB: BillingPlan = { ...basePlanMonthly, priceCents: 1200 };
      expect(comparePlanPrices(basePlanMonthly, planB)).toBe(-200);
      expect(comparePlanPrices(planB, basePlanMonthly)).toBe(200);
      expect(comparePlanPrices(basePlanMonthly, basePlanMonthly)).toBe(0);
    });

    it('throws error for different intervals', () => {
      expect(() => comparePlanPrices(basePlanMonthly, basePlanYearly)).toThrow('Cannot compare plans with different intervals directly');
    });
  });

  describe('isPlanUpgrade', () => {
    it('detects upgrade for same interval', () => {
      const higherPlan: BillingPlan = { ...basePlanMonthly, priceCents: 2000 };
      expect(isPlanUpgrade(basePlanMonthly, higherPlan)).toBe(true);
      expect(isPlanUpgrade(higherPlan, basePlanMonthly)).toBe(false);
    });

    it('detects upgrade from monthly to yearly', () => {
      expect(isPlanUpgrade(basePlanMonthly, basePlanYearly)).toBe(true);
    });

    it('detects no upgrade from yearly to monthly', () => {
      expect(isPlanUpgrade(basePlanYearly, basePlanMonthly)).toBe(false);
    });

    it('detects no upgrade for same plan', () => {
      expect(isPlanUpgrade(basePlanMonthly, basePlanMonthly)).toBe(false);
    });
  });
});
