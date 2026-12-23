import { describe, it, expect } from 'vitest';
import { filterPlansByBudget, findCheapestPlan, groupPlansByInterval } from '../src/billing-plans-filter.js';
import { BillingPlan } from '../src/billing-types.js';

describe('billing-plans-filter', () => {
  const plans: BillingPlan[] = [
    { id: '1', name: 'Basic Monthly', priceCents: 1000, interval: 'monthly' },
    { id: '2', name: 'Pro Monthly', priceCents: 2000, interval: 'monthly' },
    { id: '3', name: 'Basic Yearly', priceCents: 10000, interval: 'yearly' },
  ];

  describe('filterPlansByBudget', () => {
    it('filters plans by max budget', () => {
      const result = filterPlansByBudget(plans, 1500);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('1');
    });

    it('returns empty array if no plans fit budget', () => {
      const result = filterPlansByBudget(plans, 500);
      expect(result).toHaveLength(0);
    });

    it('throws error for negative budget', () => {
      expect(() => filterPlansByBudget(plans, -100)).toThrow('Budget cannot be negative');
    });
  });

  describe('findCheapestPlan', () => {
    it('finds the cheapest plan', () => {
      const result = findCheapestPlan(plans);
      expect(result?.id).toBe('1');
    });

    it('returns null for empty array', () => {
      expect(findCheapestPlan([])).toBeNull();
    });

    it('finds cheapest even if multiple exist', () => {
      const multiPlans: BillingPlan[] = [
        { id: '1', name: 'Cheap', priceCents: 500, interval: 'monthly' },
        { id: '2', name: 'Also Cheap', priceCents: 500, interval: 'monthly' },
      ];
      const result = findCheapestPlan(multiPlans);
      expect(result?.priceCents).toBe(500);
    });
  });

  describe('groupPlansByInterval', () => {
    it('groups plans by interval', () => {
      const result = groupPlansByInterval(plans);
      expect(result.monthly).toHaveLength(2);
      expect(result.yearly).toHaveLength(1);
      expect(result.monthly[0].id).toBe('1');
      expect(result.yearly[0].id).toBe('3');
    });

    it('returns empty arrays when no plans provided', () => {
      const result = groupPlansByInterval([]);
      expect(result.monthly).toHaveLength(0);
      expect(result.yearly).toHaveLength(0);
    });

    it('throws error for unknown interval', () => {
      const badPlans = [{ id: '1', name: 'Bad', priceCents: 100, interval: 'invalid' as any }];
      expect(() => groupPlansByInterval(badPlans)).toThrow('Unknown plan interval: invalid');
    });
  });
});
