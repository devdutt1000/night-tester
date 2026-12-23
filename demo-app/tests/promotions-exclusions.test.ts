import { describe, it, expect } from "vitest";
import {
  evaluateExclusionRules,
  validateExclusiveList,
  filterNonExclusiveResults
} from "../src/promotions-exclusions.js";
import { PromotionResult } from "../src/promotions-types.js";

describe("promotions-exclusions", () => {
  const makeResult = (promotionId: string, discountAmount = 1): PromotionResult => ({
    promotionId,
    discountAmount,
    freeShipping: false,
    freeItemIds: [],
    message: `promo ${promotionId}`
  });

  describe("evaluateExclusionRules", () => {
    it("throws when appliedResults is undefined", () => {
      expect(() =>
        evaluateExclusionRules(undefined as unknown as PromotionResult[], makeResult("n"), [])
      ).toThrow("Invalid exclusion parameters");
    });

    it("throws when appliedResults is null", () => {
      expect(() =>
        evaluateExclusionRules(null as unknown as PromotionResult[], makeResult("n"), [])
      ).toThrow("Invalid exclusion parameters");
    });

    it("throws when newResult is undefined", () => {
      expect(() =>
        evaluateExclusionRules([], undefined as unknown as PromotionResult, [])
      ).toThrow("Invalid exclusion parameters");
    });

    it("throws when exclusiveIds is null", () => {
      expect(() =>
        evaluateExclusionRules([], makeResult("n"), null as unknown as string[])
      ).toThrow("Invalid exclusion parameters");
    });

    it("appends a non-exclusive candidate when nothing exclusive is applied", () => {
      const existing = [makeResult("a")];
      const out = evaluateExclusionRules(existing, makeResult("n"), ["x"]);
      expect(out.map((r) => r.promotionId)).toEqual(["a", "n"]);
    });

    it("returns a new array when a non-exclusive candidate is appended", () => {
      const existing = [makeResult("a")];
      const out = evaluateExclusionRules(existing, makeResult("n"), []);
      expect(out).not.toBe(existing);
      expect(existing).toHaveLength(1);
    });

    it("accepts a non-exclusive candidate into an empty list", () => {
      const candidate = makeResult("n");
      const out = evaluateExclusionRules([], candidate, []);
      expect(out).toEqual([candidate]);
    });

    it("replaces all applied results with an exclusive candidate", () => {
      const candidate = makeResult("ex");
      const out = evaluateExclusionRules([makeResult("a"), makeResult("b")], candidate, ["ex"]);
      expect(out).toEqual([candidate]);
    });

    it("accepts an exclusive candidate into an empty list", () => {
      const candidate = makeResult("ex");
      const out = evaluateExclusionRules([], candidate, ["ex"]);
      expect(out).toEqual([candidate]);
    });

    it("rejects a non-exclusive candidate when an exclusive promotion is already applied", () => {
      const applied = [makeResult("ex"), makeResult("a")];
      const out = evaluateExclusionRules(applied, makeResult("n"), ["ex"]);
      expect(out).toBe(applied);
      expect(out.map((r) => r.promotionId)).toEqual(["ex", "a"]);
    });

    it("keeps applied results when an exclusive promotion is in the middle of the list", () => {
      const applied = [makeResult("a"), makeResult("ex")];
      const out = evaluateExclusionRules(applied, makeResult("n"), ["ex", "other"]);
      expect(out).toBe(applied);
    });

    it("lets an exclusive candidate replace an existing exclusive promotion", () => {
      const candidate = makeResult("ex2");
      const out = evaluateExclusionRules([makeResult("ex1")], candidate, ["ex1", "ex2"]);
      expect(out).toEqual([candidate]);
    });

    it("does not mutate the applied results array when replacing", () => {
      const applied = [makeResult("a"), makeResult("b")];
      evaluateExclusionRules(applied, makeResult("ex"), ["ex"]);
      expect(applied.map((r) => r.promotionId)).toEqual(["a", "b"]);
    });

    it("does not mutate the applied results array when appending", () => {
      const applied = [makeResult("a")];
      evaluateExclusionRules(applied, makeResult("n"), []);
      expect(applied).toHaveLength(1);
    });
  });

  describe("validateExclusiveList", () => {
    it("throws when promotionId is empty", () => {
      expect(() => validateExclusiveList("", ["a"])).toThrow("Parameters required");
    });

    it("throws when exclusiveIds is undefined", () => {
      expect(() =>
        validateExclusiveList("a", undefined as unknown as string[])
      ).toThrow("Parameters required");
    });

    it("throws when exclusiveIds is null", () => {
      expect(() =>
        validateExclusiveList("a", null as unknown as string[])
      ).toThrow("Parameters required");
    });

    it("returns true when promotionId is in the exclusive list", () => {
      expect(validateExclusiveList("a", ["x", "a"])).toBe(true);
    });

    it("returns false when promotionId is not in the exclusive list", () => {
      expect(validateExclusiveList("a", ["x", "y"])).toBe(false);
    });

    it("returns false for an empty exclusive list", () => {
      expect(validateExclusiveList("a", [])).toBe(false);
    });

    it("matches promotionId case-sensitively", () => {
      expect(validateExclusiveList("A", ["a"])).toBe(false);
    });
  });

  describe("filterNonExclusiveResults", () => {
    it("throws when results is undefined", () => {
      expect(() =>
        filterNonExclusiveResults(undefined as unknown as PromotionResult[], ["a"])
      ).toThrow("Results and exclusiveIds required");
    });

    it("throws when results is null", () => {
      expect(() =>
        filterNonExclusiveResults(null as unknown as PromotionResult[], ["a"])
      ).toThrow("Results and exclusiveIds required");
    });

    it("throws when exclusiveIds is undefined", () => {
      expect(() =>
        filterNonExclusiveResults([makeResult("a")], undefined as unknown as string[])
      ).toThrow("Results and exclusiveIds required");
    });

    it("throws when exclusiveIds is null", () => {
      expect(() =>
        filterNonExclusiveResults([makeResult("a")], null as unknown as string[])
      ).toThrow("Results and exclusiveIds required");
    });

    it("removes results whose promotionId is exclusive", () => {
      const out = filterNonExclusiveResults(
        [makeResult("a"), makeResult("ex"), makeResult("b")],
        ["ex"]
      );
      expect(out.map((r) => r.promotionId)).toEqual(["a", "b"]);
    });

    it("keeps all results when none are exclusive", () => {
      const results = [makeResult("a"), makeResult("b")];
      const out = filterNonExclusiveResults(results, ["x"]);
      expect(out).toEqual(results);
    });

    it("returns an empty array when every result is exclusive", () => {
      const out = filterNonExclusiveResults([makeResult("a"), makeResult("b")], ["a", "b"]);
      expect(out).toEqual([]);
    });

    it("returns an empty array for empty results", () => {
      expect(filterNonExclusiveResults([], ["a"])).toEqual([]);
    });

    it("returns a new array and leaves the input unchanged", () => {
      const results = [makeResult("a"), makeResult("ex")];
      const out = filterNonExclusiveResults(results, ["ex"]);
      expect(out).not.toBe(results);
      expect(results).toHaveLength(2);
    });
  });
});
