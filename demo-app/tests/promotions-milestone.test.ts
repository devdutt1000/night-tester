import { describe, it, expect } from "vitest";
import {
  evaluateMilestoneReward,
  validateMilestoneTarget,
  calculateNextMilestone
} from "../src/promotions-milestone.js";
import { CustomerProfile } from "../src/promotions-types.js";

describe("promotions-milestone", () => {
  const makeCustomer = (orderCount: number): CustomerProfile => ({
    customerId: "cust-1",
    tier: "silver",
    orderCount,
    totalSpent: 500,
    tags: []
  });

  describe("evaluateMilestoneReward", () => {
    describe("parameter validation", () => {
      it("throws when customer is missing", () => {
        expect(() =>
          evaluateMilestoneReward(undefined as unknown as CustomerProfile, 5, 10)
        ).toThrow("Invalid milestone parameters");
      });

      it("throws when milestoneOrderCount is zero", () => {
        expect(() => evaluateMilestoneReward(makeCustomer(0), 0, 10)).toThrow(
          "Invalid milestone parameters"
        );
      });

      it("throws when milestoneOrderCount is negative", () => {
        expect(() => evaluateMilestoneReward(makeCustomer(1), -1, 10)).toThrow(
          "Invalid milestone parameters"
        );
      });

      it("throws when rewardAmount is negative", () => {
        expect(() => evaluateMilestoneReward(makeCustomer(5), 5, -0.01)).toThrow(
          "Invalid milestone parameters"
        );
      });

      it("accepts a zero rewardAmount without throwing", () => {
        const result = evaluateMilestoneReward(makeCustomer(5), 5, 0);
        expect(result.promotionId).toBe("milestone-5");
        expect(result.discountAmount).toBe(0);
      });
    });

    describe("milestone matching", () => {
      it("returns milestone-none when the order count does not match the target", () => {
        const result = evaluateMilestoneReward(makeCustomer(3), 5, 10);
        expect(result).toEqual({
          promotionId: "milestone-none",
          discountAmount: 0,
          freeShipping: false,
          freeItemIds: [],
          message: "Customer order count does not match milestone target"
        });
      });

      it("returns milestone-none when the customer is past the milestone", () => {
        const result = evaluateMilestoneReward(makeCustomer(6), 5, 10);
        expect(result.promotionId).toBe("milestone-none");
        expect(result.discountAmount).toBe(0);
        expect(result.freeShipping).toBe(false);
      });

      it("applies the reward when the order count equals the milestone", () => {
        const result = evaluateMilestoneReward(makeCustomer(5), 5, 10);
        expect(result).toEqual({
          promotionId: "milestone-5",
          discountAmount: 10,
          freeShipping: true,
          freeItemIds: [],
          message: "Milestone reward for order #5 applied"
        });
      });

      it("passes the reward amount through unchanged, including fractions", () => {
        const result = evaluateMilestoneReward(makeCustomer(10), 10, 7.25);
        expect(result.discountAmount).toBe(7.25);
        expect(result.promotionId).toBe("milestone-10");
      });
    });
  });

  describe("validateMilestoneTarget", () => {
    it("throws when orderCount is negative", () => {
      expect(() => validateMilestoneTarget(-1, [5, 10])).toThrow("Invalid parameters");
    });

    it("throws when milestones is missing", () => {
      expect(() =>
        validateMilestoneTarget(5, undefined as unknown as number[])
      ).toThrow("Invalid parameters");
    });

    it("accepts orderCount of zero", () => {
      expect(validateMilestoneTarget(0, [0, 5])).toBe(true);
    });

    it("returns true when orderCount is one of the milestones", () => {
      expect(validateMilestoneTarget(10, [5, 10, 25])).toBe(true);
    });

    it("returns false when orderCount is not a milestone", () => {
      expect(validateMilestoneTarget(7, [5, 10, 25])).toBe(false);
    });

    it("returns false when the milestones list is empty", () => {
      expect(validateMilestoneTarget(5, [])).toBe(false);
    });
  });

  describe("calculateNextMilestone", () => {
    it("throws when orderCount is negative", () => {
      expect(() => calculateNextMilestone(-1, [5])).toThrow("Invalid parameters");
    });

    it("throws when milestones is missing", () => {
      expect(() =>
        calculateNextMilestone(2, null as unknown as number[])
      ).toThrow("Invalid parameters");
    });

    it("returns the distance to the nearest higher milestone", () => {
      expect(calculateNextMilestone(3, [5, 10, 25])).toBe(2);
    });

    it("finds the next milestone when the input list is unsorted", () => {
      expect(calculateNextMilestone(3, [25, 10, 5])).toBe(2);
    });

    it("does not treat an equal milestone as the next one", () => {
      expect(calculateNextMilestone(5, [5, 10])).toBe(5);
    });

    it("returns zero when no milestone is ahead of the customer", () => {
      expect(calculateNextMilestone(30, [5, 10, 25])).toBe(0);
    });

    it("returns zero when the milestones list is empty", () => {
      expect(calculateNextMilestone(0, [])).toBe(0);
    });

    it("accepts orderCount of zero and measures from the first milestone", () => {
      expect(calculateNextMilestone(0, [3, 1])).toBe(1);
    });

    it("does not mutate the caller's milestones array", () => {
      const milestones = [25, 10, 5];
      calculateNextMilestone(3, milestones);
      expect(milestones).toEqual([25, 10, 5]);
    });
  });
});
