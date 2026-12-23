import { describe, it, expect } from "vitest";
import {
  evaluatePromotionEngine,
  sortRulesByPriority,
  filterActiveRules
} from "../src/promotions-engine.js";
import { PromotionContext } from "../src/promotions-types.js";

describe("promotions-engine", () => {
  const makeContext = (cartSubtotal: number): PromotionContext => ({
    cartSubtotal,
    items: [],
    customer: {
      customerId: "c-1",
      tier: "regular",
      orderCount: 0,
      totalSpent: 0,
      tags: []
    },
    appliedPromotions: [],
    timestamp: "2026-01-01T00:00:00Z"
  });

  describe("evaluatePromotionEngine", () => {
    describe("parameter validation", () => {
      it("throws when context is null", () => {
        expect(() =>
          evaluatePromotionEngine(null as unknown as PromotionContext, [])
        ).toThrow("Invalid context or rules provided to engine");
      });

      it("throws when context is undefined", () => {
        expect(() =>
          evaluatePromotionEngine(undefined as unknown as PromotionContext, [])
        ).toThrow("Invalid context or rules provided to engine");
      });

      it("throws when rules is null", () => {
        expect(() =>
          evaluatePromotionEngine(
            makeContext(100),
            null as unknown as { id: string; minSpend: number; discount: number }[]
          )
        ).toThrow("Invalid context or rules provided to engine");
      });

      it("throws when rules is undefined", () => {
        expect(() =>
          evaluatePromotionEngine(
            makeContext(100),
            undefined as unknown as { id: string; minSpend: number; discount: number }[]
          )
        ).toThrow("Invalid context or rules provided to engine");
      });
    });

    describe("no matching rules", () => {
      it("returns a single 'none' result when rules is empty", () => {
        const results = evaluatePromotionEngine(makeContext(100), []);
        expect(results).toEqual([
          {
            promotionId: "none",
            discountAmount: 0,
            freeShipping: false,
            freeItemIds: [],
            message: "No promotions matched"
          }
        ]);
      });

      it("returns the 'none' result when subtotal is below every minSpend", () => {
        const results = evaluatePromotionEngine(makeContext(50), [
          { id: "a", minSpend: 100, discount: 10 },
          { id: "b", minSpend: 75, discount: 5 }
        ]);
        expect(results).toHaveLength(1);
        expect(results[0].promotionId).toBe("none");
        expect(results[0].discountAmount).toBe(0);
        expect(results[0].message).toBe("No promotions matched");
      });

      it("returns the 'none' result for a zero subtotal with a positive minSpend", () => {
        const results = evaluatePromotionEngine(makeContext(0), [
          { id: "a", minSpend: 1, discount: 10 }
        ]);
        expect(results[0].promotionId).toBe("none");
      });
    });

    describe("matching rules", () => {
      it("applies a rule when subtotal exactly equals minSpend", () => {
        const results = evaluatePromotionEngine(makeContext(100), [
          { id: "spring", minSpend: 100, discount: 10 }
        ]);
        expect(results).toHaveLength(1);
        expect(results[0].promotionId).toBe("spring");
        expect(results[0].discountAmount).toBe(10);
      });

      it("applies a rule when subtotal exceeds minSpend", () => {
        const results = evaluatePromotionEngine(makeContext(200), [
          { id: "spring", minSpend: 100, discount: 10 }
        ]);
        expect(results[0].discountAmount).toBe(20);
      });

      it("computes discountAmount as subtotal * discount / 100", () => {
        const results = evaluatePromotionEngine(makeContext(250), [
          { id: "r", minSpend: 0, discount: 15 }
        ]);
        expect(results[0].discountAmount).toBe(37.5);
      });

      it("returns a zero discount when the rule discount is zero", () => {
        const results = evaluatePromotionEngine(makeContext(100), [
          { id: "zero", minSpend: 0, discount: 0 }
        ]);
        expect(results[0].promotionId).toBe("zero");
        expect(results[0].discountAmount).toBe(0);
      });

      it("builds the full applied result shape with the rule message", () => {
        const results = evaluatePromotionEngine(makeContext(100), [
          { id: "summer", minSpend: 50, discount: 20 }
        ]);
        expect(results).toEqual([
          {
            promotionId: "summer",
            discountAmount: 20,
            freeShipping: false,
            freeItemIds: [],
            message: "Applied rule summer for 20% off"
          }
        ]);
      });

      it("never grants free shipping or free items on applied results", () => {
        const results = evaluatePromotionEngine(makeContext(100), [
          { id: "r", minSpend: 0, discount: 5 }
        ]);
        expect(results[0].freeShipping).toBe(false);
        expect(results[0].freeItemIds).toEqual([]);
      });
    });

    describe("multiple rules", () => {
      it("returns one result per matching rule, in input order", () => {
        const results = evaluatePromotionEngine(makeContext(300), [
          { id: "first", minSpend: 100, discount: 10 },
          { id: "second", minSpend: 200, discount: 20 },
          { id: "third", minSpend: 0, discount: 5 }
        ]);
        expect(results.map(r => r.promotionId)).toEqual(["first", "second", "third"]);
        expect(results.map(r => r.discountAmount)).toEqual([30, 60, 15]);
      });

      it("omits non-matching rules when only some match", () => {
        const results = evaluatePromotionEngine(makeContext(150), [
          { id: "low", minSpend: 100, discount: 10 },
          { id: "high", minSpend: 500, discount: 50 }
        ]);
        expect(results).toHaveLength(1);
        expect(results[0].promotionId).toBe("low");
        expect(results.some(r => r.promotionId === "none")).toBe(false);
      });
    });
  });

  describe("sortRulesByPriority", () => {
    it("throws when rules is null", () => {
      expect(() =>
        sortRulesByPriority(null as unknown as { priority: number }[])
      ).toThrow("Rules must be an array");
    });

    it("throws when rules is undefined", () => {
      expect(() =>
        sortRulesByPriority(undefined as unknown as { priority: number }[])
      ).toThrow("Rules must be an array");
    });

    it("throws when rules is a non-array object", () => {
      expect(() =>
        sortRulesByPriority({ priority: 1 } as unknown as { priority: number }[])
      ).toThrow("Rules must be an array");
    });

    it("returns an empty array for empty input", () => {
      expect(sortRulesByPriority([])).toEqual([]);
    });

    it("sorts rules by priority descending", () => {
      const sorted = sortRulesByPriority([
        { id: "low", priority: 1 },
        { id: "high", priority: 9 },
        { id: "mid", priority: 5 }
      ]);
      expect(sorted.map(r => r.id)).toEqual(["high", "mid", "low"]);
    });

    it("does not mutate the input array", () => {
      const input = [
        { id: "a", priority: 1 },
        { id: "b", priority: 3 }
      ];
      const snapshot = [...input];
      const sorted = sortRulesByPriority(input);
      expect(input).toEqual(snapshot);
      expect(sorted).not.toBe(input);
    });

    it("keeps the original order for equal priorities", () => {
      const sorted = sortRulesByPriority([
        { id: "first", priority: 2 },
        { id: "second", priority: 2 },
        { id: "top", priority: 5 }
      ]);
      expect(sorted.map(r => r.id)).toEqual(["top", "first", "second"]);
    });

    it("preserves extra properties on each rule", () => {
      const sorted = sortRulesByPriority([
        { id: "a", priority: 1, name: "Alpha" },
        { id: "b", priority: 2, name: "Beta" }
      ]);
      expect(sorted[0]).toEqual({ id: "b", priority: 2, name: "Beta" });
    });
  });

  describe("filterActiveRules", () => {
    it("throws when rules is null", () => {
      expect(() =>
        filterActiveRules(null as unknown as { id: string; active: boolean }[])
      ).toThrow("Rules array is required");
    });

    it("throws when rules is undefined", () => {
      expect(() =>
        filterActiveRules(undefined as unknown as { id: string; active: boolean }[])
      ).toThrow("Rules array is required");
    });

    it("returns an empty array for empty input without throwing", () => {
      expect(filterActiveRules([])).toEqual([]);
    });

    it("keeps only rules whose active flag is true", () => {
      const result = filterActiveRules([
        { id: "on", active: true },
        { id: "off", active: false },
        { id: "on2", active: true }
      ]);
      expect(result).toEqual([
        { id: "on", active: true },
        { id: "on2", active: true }
      ]);
    });

    it("returns an empty array when every rule is inactive", () => {
      expect(
        filterActiveRules([
          { id: "a", active: false },
          { id: "b", active: false }
        ])
      ).toEqual([]);
    });

    it("returns a new array rather than the input reference", () => {
      const input = [{ id: "a", active: true }];
      const result = filterActiveRules(input);
      expect(result).not.toBe(input);
      expect(result).toEqual(input);
    });
  });
});
