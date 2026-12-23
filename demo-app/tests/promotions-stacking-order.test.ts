import { describe, it, expect } from "vitest";
import {
  evaluateStackingPriorityOrder,
  validateStackingSequence,
  calculateStackingSavingsOrder
} from "../src/promotions-stacking-order.js";
import { PromotionResult } from "../src/promotions-types.js";

function makeResult(overrides: Partial<PromotionResult> = {}): PromotionResult {
  return {
    promotionId: "promo",
    discountAmount: 0,
    freeShipping: false,
    freeItemIds: [],
    message: "",
    ...overrides
  };
}

describe("promotions-stacking-order", () => {
  describe("evaluateStackingPriorityOrder", () => {
    it("throws when results is null", () => {
      expect(() =>
        evaluateStackingPriorityOrder(null as unknown as PromotionResult[])
      ).toThrow("Results array required");
    });

    it("throws when results is undefined", () => {
      expect(() =>
        evaluateStackingPriorityOrder(undefined as unknown as PromotionResult[])
      ).toThrow("Results array required");
    });

    it("returns an empty array for empty input", () => {
      expect(evaluateStackingPriorityOrder([])).toEqual([]);
    });

    it("returns a single-element array unchanged", () => {
      const only = makeResult({ promotionId: "only" });
      const out = evaluateStackingPriorityOrder([only]);
      expect(out).toEqual([only]);
    });

    it("ranks free-item promotions first, then free shipping, then others", () => {
      const other = makeResult({ promotionId: "other" });
      const shipping = makeResult({ promotionId: "ship", freeShipping: true });
      const item = makeResult({ promotionId: "item", freeItemIds: ["sku-1"] });

      const out = evaluateStackingPriorityOrder([other, shipping, item]);
      expect(out.map(r => r.promotionId)).toEqual(["item", "ship", "other"]);
    });

    it("gives free items priority over free shipping when both are present", () => {
      const both = makeResult({
        promotionId: "both",
        freeShipping: true,
        freeItemIds: ["sku-2"]
      });
      const shipping = makeResult({ promotionId: "ship", freeShipping: true });

      const out = evaluateStackingPriorityOrder([shipping, both]);
      expect(out.map(r => r.promotionId)).toEqual(["both", "ship"]);
    });

    it("treats a non-empty freeItemIds as score 3 even when freeShipping is false", () => {
      const item = makeResult({ promotionId: "item", freeItemIds: ["a"] });
      const other = makeResult({ promotionId: "other" });

      const out = evaluateStackingPriorityOrder([other, item]);
      expect(out[0].promotionId).toBe("item");
    });

    it("keeps original relative order for results with equal scores (stable sort)", () => {
      const a = makeResult({ promotionId: "a", discountAmount: 5 });
      const b = makeResult({ promotionId: "b", discountAmount: 1 });
      const c = makeResult({ promotionId: "c", discountAmount: 9 });

      const out = evaluateStackingPriorityOrder([a, b, c]);
      expect(out.map(r => r.promotionId)).toEqual(["a", "b", "c"]);
    });

    it("does not mutate the input array", () => {
      const other = makeResult({ promotionId: "other" });
      const item = makeResult({ promotionId: "item", freeItemIds: ["x"] });
      const input = [other, item];
      const snapshot = [...input];

      evaluateStackingPriorityOrder(input);
      expect(input).toEqual(snapshot);
      expect(input[0]).toBe(other);
    });

    it("returns a new array instance", () => {
      const input = [makeResult()];
      const out = evaluateStackingPriorityOrder(input);
      expect(out).not.toBe(input);
    });
  });

  describe("validateStackingSequence", () => {
    it("throws when results is null", () => {
      expect(() =>
        validateStackingSequence(null as unknown as PromotionResult[])
      ).toThrow("Results required");
    });

    it("throws when results is undefined", () => {
      expect(() =>
        validateStackingSequence(undefined as unknown as PromotionResult[])
      ).toThrow("Results required");
    });

    it("returns true for an empty array", () => {
      expect(validateStackingSequence([])).toBe(true);
    });

    it("returns true for exactly one result", () => {
      expect(validateStackingSequence([makeResult()])).toBe(true);
    });

    it("returns true at the boundary of 10 results", () => {
      const ten = Array.from({ length: 10 }, (_, i) =>
        makeResult({ promotionId: `p${i}` })
      );
      expect(validateStackingSequence(ten)).toBe(true);
    });

    it("returns false when there are 11 results", () => {
      const eleven = Array.from({ length: 11 }, (_, i) =>
        makeResult({ promotionId: `p${i}` })
      );
      expect(validateStackingSequence(eleven)).toBe(false);
    });

    it("returns false for a much larger list", () => {
      const many = Array.from({ length: 50 }, () => makeResult());
      expect(validateStackingSequence(many)).toBe(false);
    });
  });

  describe("calculateStackingSavingsOrder", () => {
    it("throws when results is null", () => {
      expect(() =>
        calculateStackingSavingsOrder(null as unknown as PromotionResult[])
      ).toThrow("Results required");
    });

    it("throws when results is undefined", () => {
      expect(() =>
        calculateStackingSavingsOrder(undefined as unknown as PromotionResult[])
      ).toThrow("Results required");
    });

    it("returns an empty array for empty input", () => {
      expect(calculateStackingSavingsOrder([])).toEqual([]);
    });

    it("maps each result to its discountAmount in input order", () => {
      const results = [
        makeResult({ discountAmount: 10 }),
        makeResult({ discountAmount: 0 }),
        makeResult({ discountAmount: 2.5 })
      ];
      expect(calculateStackingSavingsOrder(results)).toEqual([10, 0, 2.5]);
    });

    it("does not reorder results by savings", () => {
      const results = [
        makeResult({ discountAmount: 1 }),
        makeResult({ discountAmount: 100 })
      ];
      expect(calculateStackingSavingsOrder(results)).toEqual([1, 100]);
    });
  });
});
