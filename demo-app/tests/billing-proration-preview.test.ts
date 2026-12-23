import { describe, it, expect } from 'vitest';
import { computeUpgradeProration, estimateNextCycleProration, shouldImmediateInvoice } from '../src/billing-proration-preview.js';
import { BillingPlan } from '../src/billing-types.js';

describe('computeUpgradeProration', () => {
  const currentPlan: BillingPlan = { id: 'basic', name: 'Basic', priceCents: 1000, interval: 'monthly' };
  const upgradePlan: BillingPlan = { id: 'pro', name: 'Pro', priceCents: 2000, interval: 'monthly' };

  it('should compute correct proration for mid-cycle upgrade', () => {
    const result = computeUpgradeProration(currentPlan, upgradePlan, 15, 30);
    // Unused ratio = (30-15)/30 = 0.5
    // unusedCredit = 1000 * 0.5 = 500
    // newPlanCost = 2000 * 0.5 = 1000
    // net = 1000 - 500 = 500
    expect(result).toEqual({ chargeCents: 1000, creditCents: 500, netCents: 500 });
  });

  it('should handle full remaining cycle', () => {
    const result = computeUpgradeProration(currentPlan, upgradePlan, 0, 30);
    expect(result).toEqual({ chargeCents: 2000, creditCents: 1000, netCents: 1000 });
  });

  it('should throw error for invalid timing', () => {
    expect(() => computeUpgradeProration(currentPlan, upgradePlan, -1, 30)).toThrow('Invalid elapsed time');
    expect(() => computeUpgradeProration(currentPlan, upgradePlan, 30, 30)).toThrow('Invalid elapsed time');
    expect(() => computeUpgradeProration(currentPlan, upgradePlan, 40, 30)).toThrow('Invalid elapsed time');
  });
});

describe('estimateNextCycleProration', () => {
  const plan: BillingPlan = { id: 'basic', name: 'Basic', priceCents: 1000, interval: 'monthly' };

  it('should estimate base price without add-ons', () => {
    expect(estimateNextCycleProration(plan, 0, 100)).toBe(1000);
  });

  it('should estimate price with add-ons', () => {
    expect(estimateNextCycleProration(plan, 5, 200)).toBe(2000);
  });

  it('should throw error for negative inputs', () => {
    expect(() => estimateNextCycleProration(plan, -1, 100)).toThrow('Add-on quantities and prices cannot be negative');
    expect(() => estimateNextCycleProration(plan, 5, -100)).toThrow('Add-on quantities and prices cannot be negative');
  });
});

describe('shouldImmediateInvoice', () => {
  it('should return true when net >= threshold', () => {
    expect(shouldImmediateInvoice(100, 50)).toBe(true);
    expect(shouldImmediateInvoice(50, 50)).toBe(true);
  });

  it('should return false when net < threshold', () => {
    expect(shouldImmediateInvoice(49, 50)).toBe(false);
  });

  it('should throw error for negative threshold', () => {
    expect(() => shouldImmediateInvoice(100, -1)).toThrow('Threshold cannot be negative');
  });
});
