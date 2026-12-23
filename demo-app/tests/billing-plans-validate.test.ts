import { describe, it, expect } from 'vitest';
import { validatePlan, calculateAnnualDiscount, formatPlanSummary } from '../src/billing-plans-validate.js';
import { BillingPlan } from '../src/billing-types.js';

describe('validatePlan', () => {
  it('should return true for a valid plan', () => {
    const plan: BillingPlan = { id: 'plan_1', name: 'Basic', priceCents: 1000, interval: 'monthly' };
    expect(validatePlan(plan)).toBe(true);
  });

  it('should throw an error if ID is empty or whitespace', () => {
    const plan: BillingPlan = { id: '', name: 'Basic', priceCents: 1000, interval: 'monthly' };
    expect(() => validatePlan(plan)).toThrow('Plan ID cannot be empty');
    
    plan.id = '   ';
    expect(() => validatePlan(plan)).toThrow('Plan ID cannot be empty');
  });

  it('should throw an error if price is negative', () => {
    const plan: BillingPlan = { id: 'plan_1', name: 'Basic', priceCents: -1, interval: 'monthly' };
    expect(() => validatePlan(plan)).toThrow('Plan price cannot be negative');
  });

  it('should throw an error for invalid billing interval', () => {
    const plan: any = { id: 'plan_1', name: 'Basic', priceCents: 1000, interval: 'weekly' };
    expect(() => validatePlan(plan)).toThrow('Invalid billing interval');
  });
});

describe('calculateAnnualDiscount', () => {
  it('should throw an error for discount percentage out of range', () => {
    const plan: BillingPlan = { id: 'plan_1', name: 'Basic', priceCents: 1000, interval: 'yearly' };
    expect(() => calculateAnnualDiscount(plan, -1)).toThrow('Discount percentage must be between 0 and 100');
    expect(() => calculateAnnualDiscount(plan, 101)).toThrow('Discount percentage must be between 0 and 100');
  });

  it('should return original price if interval is not yearly', () => {
    const plan: BillingPlan = { id: 'plan_1', name: 'Basic', priceCents: 1000, interval: 'monthly' };
    expect(calculateAnnualDiscount(plan, 20)).toBe(1000);
  });

  it('should calculate discount correctly for yearly plans', () => {
    const plan: BillingPlan = { id: 'plan_1', name: 'Basic', priceCents: 1000, interval: 'yearly' };
    expect(calculateAnnualDiscount(plan, 20)).toBe(800);
    expect(calculateAnnualDiscount(plan, 50)).toBe(500);
    expect(calculateAnnualDiscount(plan, 0)).toBe(1000);
    expect(calculateAnnualDiscount(plan, 100)).toBe(0);
  });

  it('should round correctly', () => {
    // 1000 * 33.33 / 100 = 333.3 -> 333
    // 1000 - 333 = 667
    const plan: BillingPlan = { id: 'plan_1', name: 'Basic', priceCents: 1000, interval: 'yearly' };
    expect(calculateAnnualDiscount(plan, 33.33)).toBe(667);
  });
});

describe('formatPlanSummary', () => {
  it('should return a formatted string for a valid plan', () => {
    const plan: BillingPlan = { id: 'plan_1', name: 'Basic Plan', priceCents: 1250, interval: 'monthly' };
    expect(formatPlanSummary(plan)).toBe('Basic Plan ($12.50 / monthly)');
  });

  it('should throw if validation fails', () => {
    const plan: any = { id: '', name: 'Basic', priceCents: 1000, interval: 'monthly' };
    expect(() => formatPlanSummary(plan)).toThrow('Plan ID cannot be empty');
  });
});
