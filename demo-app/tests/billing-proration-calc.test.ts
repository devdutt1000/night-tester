import { describe, it, expect } from 'vitest';
import { calculatePrortionAmount, determineProrationCredit, validateProrationEligibility } from '../src/billing-proration-calc.js';
import { BillingPlan } from '../src/billing-types.js';

describe('calculatePrortionAmount', () => {
  const plan: BillingPlan = { id: 'p1', name: 'Plan 1', priceCents: 1000, interval: 'monthly' };

  it('calculates full amount when all time remains', () => {
    expect(calculatePrortionAmount(plan, 100, 100)).toBe(1000);
  });

  it('calculates zero when no time remains', () => {
    expect(calculatePrortionAmount(plan, 100, 0)).toBe(0);
  });

  it('calculates partial amount', () => {
    expect(calculatePrortionAmount(plan, 100, 50)).toBe(500);
  });

  it('rounds correctly', () => {
    // 333.33 -> 333
    expect(calculatePrortionAmount({ ...plan, priceCents: 1000 }, 3, 1)).toBe(333);
    // 666.66 -> 667
    expect(calculatePrortionAmount({ ...plan, priceCents: 1000 }, 3, 2)).toBe(667);
  });

  it('throws error for non-positive total period', () => {
    expect(() => calculatePrortionAmount(plan, 0, 0)).toThrow('Total period must be greater than zero');
    expect(() => calculatePrortionAmount(plan, -100, 50)).toThrow('Total period must be greater than zero');
  });

  it('throws error for out of bounds remaining seconds', () => {
    expect(() => calculatePrortionAmount(plan, 100, -1)).toThrow('Remaining seconds out of bounds');
    expect(() => calculatePrortionAmount(plan, 100, 101)).toThrow('Remaining seconds out of bounds');
  });
});

describe('determineProrationCredit', () => {
  const oldPlan: BillingPlan = { id: 'p1', name: 'Old', priceCents: 1000, interval: 'monthly' };
  const newPlan: BillingPlan = { id: 'p2', name: 'New', priceCents: 500, interval: 'monthly' };

  it('calculates credit based on old plan price', () => {
    expect(determineProrationCredit(oldPlan, newPlan, 50, 100)).toBe(500);
  });

  it('caps credit at new plan price', () => {
    // Old plan 1000, 100% unused = 1000 credit, but new plan only 500
    expect(determineProrationCredit(oldPlan, newPlan, 100, 100)).toBe(500);
  });

  it('throws error for invalid parameters', () => {
    expect(() => determineProrationCredit(oldPlan, newPlan, -1, 100)).toThrow('Invalid time parameters for credit calculation');
    expect(() => determineProrationCredit(oldPlan, newPlan, 50, 0)).toThrow('Invalid time parameters for credit calculation');
  });
});

describe('validateProrationEligibility', () => {
  it('returns true when eligible', () => {
    expect(validateProrationEligibility(false, false)).toBe(true);
  });

  it('throws when trial', () => {
    expect(() => validateProrationEligibility(true, false)).toThrow('Cannot prorate during trial period');
  });

  it('throws when past due', () => {
    expect(() => validateProrationEligibility(false, true)).toThrow('Cannot prorate subscription with past due balance');
  });
});
