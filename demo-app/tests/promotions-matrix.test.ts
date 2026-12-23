import { describe, it, expect } from "vitest";
import {
  evaluateStackingExclusivityMatrix,
  validateMatrixRuleExists,
  filterMatrixCompatible
} from "../src/promotions-matrix.js";
import { PromotionResult } from "../src/promotions-types.js";

describe("promotions-matrix", () => {
  const makeResult = (promotionId: string, discountAmount = 1): PromotionResult => ({
    promotionId,
    discountAmount,
    freeShipping: false,
    freeItemIds: [],
    message: `promo ${promotionId}`
  });

  describe("evaluateStackingExclusivityMatrix", () => {
    it("throws when existingResults is undefined", () => {
      expect(() =>
        evaluateStackingExclusivityMatrix(undefined as unknown as PromotionResult[], makeResult("n"), {})
      ).toThrow("Invalid exclusivity matrix parameters");
    });

    it("throws when existingResults is null", () => {
      expect(() =>
        evaluateStackingExclusivityMatrix(null as unknown as PromotionResult[], makeResult("n"), {})
      ).toThrow("Invalid exclusivity matrix parameters");
    });

    it("throws when candidateResult is undefined", () => {
      expect(() =>
        evaluateStackingExclusivityMatrix([], undefined as unknown as PromotionResult, {})
      ).toThrow("Invalid exclusivity matrix parameters");
    });

    it("throws when matrix is null", () => {
      expect(() =>
        evaluateStackingExclusivityMatrix([], makeResult("n"), null as unknown as Record<string, string[]>)
      ).toThrow("Invalid exclusivity matrix parameters");
    });

    it("appends the candidate to an empty list when there is no conflict", () => {
      const candidate = makeResult("n");
      const out = evaluateStackingExclusivityMatrix([], candidate, {});
      expect(out).toEqual([candidate]);
    });

    it("appends the candidate when its matrix entry lists no applied promotion", () => {
      const existing = [makeResult("a")];
      const out = evaluateStackingExclusivityMatrix(existing, makeResult("n"), { n: ["x"] });
      expect(out.map((r) => r.promotionId)).toEqual(["a", "n"]);
    });

    it("appends the candidate when it has no matrix entry at all", () => {
      const existing = [makeResult("a")];
      const out = evaluateStackingExclusivityMatrix(existing, makeResult("n"), { a: ["n"] });
      expect(out.map((r) => r.promotionId)).toEqual(["a", "n"]);
    });

    it("returns a new array when appending, leaving the input unchanged", () => {
      const existing = [makeResult("a")];
      const out = evaluateStackingExclusivityMatrix(existing, makeResult("n"), {});
      expect(out).not.toBe(existing);
      expect(existing).toHaveLength(1);
    });

    it("returns existingResults unchanged when the candidate conflicts with an applied promotion", () => {
      const existing = [makeResult("a"), makeResult("b")];
      const out = evaluateStackingExclusivityMatrix(existing, makeResult("n"), { n: ["b"] });
      expect(out).toBe(existing);
      expect(out.map((r) => r.promotionId)).toEqual(["a", "b"]);
    });

    it("does not reject on conflict when the matrix lists the applied promotion only on the reverse side", () => {
      const existing = [makeResult("a")];
      const out = evaluateStackingExclusivityMatrix(existing, makeResult("n"), { a: ["n"] });
      expect(out.map((r) => r.promotionId)).toEqual(["a", "n"]);
    });

    it("accepts the candidate into an empty list even when the matrix has an entry for it", () => {
      const candidate = makeResult("n");
      const out = evaluateStackingExclusivityMatrix([], candidate, { n: ["x"] });
      expect(out).toEqual([candidate]);
    });
  });

  describe("validateMatrixRuleExists", () => {
    it("throws when promotionId is empty", () => {
      expect(() => validateMatrixRuleExists("", { a: [] })).toThrow("Parameters required");
    });

    it("throws when matrix is null", () => {
      expect(() =>
        validateMatrixRuleExists("a", null as unknown as Record<string, string[]>)
      ).toThrow("Parameters required");
    });

    it("throws when matrix is undefined", () => {
      expect(() =>
        validateMatrixRuleExists("a", undefined as unknown as Record<string, string[]>)
      ).toThrow("Parameters required");
    });

    it("returns true when the promotion has a rule with restrictions", () => {
      expect(validateMatrixRuleExists("a", { a: ["b"] })).toBe(true);
    });

    it("returns true when the promotion has a rule with an empty restriction list", () => {
      expect(validateMatrixRuleExists("a", { a: [] })).toBe(true);
    });

    it("returns false when the promotion has no rule in the matrix", () => {
      expect(validateMatrixRuleExists("z", { a: ["b"] })).toBe(false);
    });

    it("returns false for any id against an empty matrix", () => {
      expect(validateMatrixRuleExists("a", {})).toBe(false);
    });
  });

  describe("filterMatrixCompatible", () => {
    it("throws when candidates is null", () => {
      expect(() =>
        filterMatrixCompatible(null as unknown as PromotionResult[], [], {})
      ).toThrow("Invalid parameters");
    });

    it("throws when activeIds is undefined", () => {
      expect(() =>
        filterMatrixCompatible([], undefined as unknown as string[], {})
      ).toThrow("Invalid parameters");
    });

    it("throws when matrix is null", () => {
      expect(() =>
        filterMatrixCompatible([], [], null as unknown as Record<string, string[]>)
      ).toThrow("Invalid parameters");
    });

    it("returns an empty array when there are no candidates", () => {
      expect(filterMatrixCompatible([], ["a"], { a: ["b"] })).toEqual([]);
    });

    it("keeps every candidate when there are no active promotions", () => {
      const candidates = [makeResult("a"), makeResult("b")];
      const out = filterMatrixCompatible(candidates, [], { a: ["b"], b: ["a"] });
      expect(out).toEqual(candidates);
    });

    it("removes a candidate whose restriction list contains an active promotion", () => {
      const candidates = [makeResult("a"), makeResult("b")];
      const out = filterMatrixCompatible(candidates, ["x"], { a: ["x"] });
      expect(out.map((r) => r.promotionId)).toEqual(["b"]);
    });

    it("keeps a candidate that has no matrix entry", () => {
      const candidates = [makeResult("a")];
      const out = filterMatrixCompatible(candidates, ["x"], {});
      expect(out.map((r) => r.promotionId)).toEqual(["a"]);
    });

    it("keeps a candidate whose restriction list is empty", () => {
      const candidates = [makeResult("a")];
      const out = filterMatrixCompatible(candidates, ["x"], { a: [] });
      expect(out.map((r) => r.promotionId)).toEqual(["a"]);
    });

    it("preserves the original order of compatible candidates", () => {
      const candidates = [makeResult("c"), makeResult("a"), makeResult("b"), makeResult("d")];
      const out = filterMatrixCompatible(candidates, ["x"], { a: ["x"], d: ["x"] });
      expect(out.map((r) => r.promotionId)).toEqual(["c", "b"]);
    });

    it("removes nothing when the active promotion is not in any restriction list", () => {
      const candidates = [makeResult("a"), makeResult("b")];
      const out = filterMatrixCompatible(candidates, ["y"], { a: ["x"], b: ["z"] });
      expect(out.map((r) => r.promotionId)).toEqual(["a", "b"]);
    });

    it("returns a new array and does not mutate the input candidates", () => {
      const candidates = [makeResult("a"), makeResult("b")];
      const out = filterMatrixCompatible(candidates, ["x"], { a: ["x"] });
      expect(out).not.toBe(candidates);
      expect(candidates).toHaveLength(2);
    });
  });
});
