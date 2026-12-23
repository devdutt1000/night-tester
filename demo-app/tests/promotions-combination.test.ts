import { describe, it, expect } from "vitest";
import {
  evaluateCombinationRules,
  validateIncompatibility,
  filterCompatiblePromotions
} from "../src/promotions-combination.js";
import { PromotionResult } from "../src/promotions-types.js";

describe("promotions-combination", () => {
  const makeResult = (promotionId: string, discountAmount = 1): PromotionResult => ({
    promotionId,
    discountAmount,
    freeShipping: false,
    freeItemIds: [],
    message: `promo ${promotionId}`
  });

  describe("evaluateCombinationRules", () => {
    it("throws when existingResults is undefined", () => {
      expect(() =>
        evaluateCombinationRules(undefined as unknown as PromotionResult[], makeResult("c"), [])
      ).toThrow("Invalid combination rule parameters");
    });

    it("throws when existingResults is null", () => {
      expect(() =>
        evaluateCombinationRules(null as unknown as PromotionResult[], makeResult("c"), [])
      ).toThrow("Invalid combination rule parameters");
    });

    it("throws when candidateResult is undefined", () => {
      expect(() =>
        evaluateCombinationRules([], undefined as unknown as PromotionResult, [])
      ).toThrow("Invalid combination rule parameters");
    });

    it("throws when incompatibleIds is null", () => {
      expect(() =>
        evaluateCombinationRules([], makeResult("c"), null as unknown as string[])
      ).toThrow("Invalid combination rule parameters");
    });

    it("appends the candidate when no incompatible ids are involved", () => {
      const existing = [makeResult("a")];
      const candidate = makeResult("c");
      const out = evaluateCombinationRules(existing, candidate, ["x"]);
      expect(out.map((r) => r.promotionId)).toEqual(["a", "c"]);
    });

    it("returns a new array when the candidate is accepted", () => {
      const existing = [makeResult("a")];
      const out = evaluateCombinationRules(existing, makeResult("c"), []);
      expect(out).not.toBe(existing);
      expect(existing).toHaveLength(1);
    });

    it("accepts the candidate into an empty existing list", () => {
      const candidate = makeResult("c");
      const out = evaluateCombinationRules([], candidate, []);
      expect(out).toEqual([candidate]);
    });

    it("returns the existing results reference when an existing promotion is incompatible", () => {
      const existing = [makeResult("a"), makeResult("b")];
      const out = evaluateCombinationRules(existing, makeResult("c"), ["b"]);
      expect(out).toBe(existing);
      expect(out.map((r) => r.promotionId)).toEqual(["a", "b"]);
    });

    it("rejects the candidate when its own id is in the incompatible list", () => {
      const existing = [makeResult("a")];
      const out = evaluateCombinationRules(existing, makeResult("c"), ["c"]);
      expect(out).toBe(existing);
      expect(out.map((r) => r.promotionId)).toEqual(["a"]);
    });

    it("rejects the candidate when the existing list is empty but candidate is incompatible", () => {
      const existing: PromotionResult[] = [];
      const out = evaluateCombinationRules(existing, makeResult("c"), ["c"]);
      expect(out).toBe(existing);
      expect(out).toHaveLength(0);
    });

    it("accepts the candidate when incompatibleIds is empty", () => {
      const out = evaluateCombinationRules([makeResult("a")], makeResult("b"), []);
      expect(out.map((r) => r.promotionId)).toEqual(["a", "b"]);
    });

    it("does not mutate the input existing results", () => {
      const existing = [makeResult("a")];
      evaluateCombinationRules(existing, makeResult("c"), []);
      expect(existing.map((r) => r.promotionId)).toEqual(["a"]);
    });

    it("preserves the identity of existing result objects when accepted", () => {
      const first = makeResult("a");
      const out = evaluateCombinationRules([first], makeResult("c"), []);
      expect(out[0]).toBe(first);
    });
  });

  describe("validateIncompatibility", () => {
    it("throws when id1 is empty", () => {
      expect(() => validateIncompatibility("", "b", {})).toThrow(
        "Invalid incompatibility parameters"
      );
    });

    it("throws when id2 is empty", () => {
      expect(() => validateIncompatibility("a", "", {})).toThrow(
        "Invalid incompatibility parameters"
      );
    });

    it("throws when the matrix is null", () => {
      expect(() =>
        validateIncompatibility("a", "b", null as unknown as Record<string, string[]>)
      ).toThrow("Invalid incompatibility parameters");
    });

    it("returns true when id2 is listed under id1", () => {
      expect(validateIncompatibility("a", "b", { a: ["b"] })).toBe(true);
    });

    it("returns true when id1 is listed under id2 (symmetric)", () => {
      expect(validateIncompatibility("a", "b", { b: ["a"] })).toBe(true);
    });

    it("returns false when neither id lists the other", () => {
      expect(validateIncompatibility("a", "b", { a: ["c"], b: ["d"] })).toBe(false);
    });

    it("returns false when the ids have no entries in the matrix", () => {
      expect(validateIncompatibility("a", "b", {})).toBe(false);
    });

    it("returns false when only unrelated keys exist", () => {
      expect(validateIncompatibility("a", "b", { z: ["y"] })).toBe(false);
    });

    it("returns false for the same id when it is not self-listed", () => {
      expect(validateIncompatibility("a", "a", { b: ["c"] })).toBe(false);
    });

    it("returns true for the same id when it is self-listed", () => {
      expect(validateIncompatibility("a", "a", { a: ["a"] })).toBe(true);
    });
  });

  describe("filterCompatiblePromotions", () => {
    it("throws when candidates is undefined", () => {
      expect(() =>
        filterCompatiblePromotions(undefined as unknown as PromotionResult[], [], {})
      ).toThrow("Invalid parameters");
    });

    it("throws when activeIds is null", () => {
      expect(() =>
        filterCompatiblePromotions([], null as unknown as string[], {})
      ).toThrow("Invalid parameters");
    });

    it("throws when the matrix is undefined", () => {
      expect(() =>
        filterCompatiblePromotions([], [], undefined as unknown as Record<string, string[]>)
      ).toThrow("Invalid parameters");
    });

    it("returns all candidates when there are no active ids", () => {
      const candidates = [makeResult("a"), makeResult("b")];
      const out = filterCompatiblePromotions(candidates, [], { a: ["b"] });
      expect(out.map((r) => r.promotionId)).toEqual(["a", "b"]);
    });

    it("returns an empty array when there are no candidates", () => {
      expect(filterCompatiblePromotions([], ["x"], { x: ["y"] })).toEqual([]);
    });

    it("removes a candidate incompatible with an active id", () => {
      const candidates = [makeResult("a"), makeResult("b"), makeResult("c")];
      const out = filterCompatiblePromotions(candidates, ["b"], { a: ["b"] });
      expect(out.map((r) => r.promotionId)).toEqual(["b", "c"]);
    });

    it("removes a candidate when the incompatibility is declared on the active side", () => {
      const candidates = [makeResult("a"), makeResult("c")];
      const out = filterCompatiblePromotions(candidates, ["b"], { b: ["a"] });
      expect(out.map((r) => r.promotionId)).toEqual(["c"]);
    });

    it("keeps candidates that are compatible with every active id", () => {
      const candidates = [makeResult("a"), makeResult("b")];
      const out = filterCompatiblePromotions(candidates, ["x", "y"], { x: ["z"] });
      expect(out.map((r) => r.promotionId)).toEqual(["a", "b"]);
    });

    it("removes a candidate that conflicts with any one of several active ids", () => {
      const candidates = [makeResult("a"), makeResult("b")];
      const out = filterCompatiblePromotions(candidates, ["x", "y"], { a: ["y"] });
      expect(out.map((r) => r.promotionId)).toEqual(["b"]);
    });

    it("preserves candidate order and result object identity", () => {
      const first = makeResult("a");
      const second = makeResult("b");
      const third = makeResult("c");
      const out = filterCompatiblePromotions([first, second, third], ["b"], { a: ["b"] });
      expect(out).toEqual([second, third]);
      expect(out[0]).toBe(second);
      expect(out[1]).toBe(third);
    });

    it("does not mutate the input candidates array", () => {
      const candidates = [makeResult("a"), makeResult("b")];
      filterCompatiblePromotions(candidates, ["b"], { a: ["b"] });
      expect(candidates.map((r) => r.promotionId)).toEqual(["a", "b"]);
    });

    it("returns a new array even when nothing is removed", () => {
      const candidates = [makeResult("a")];
      const out = filterCompatiblePromotions(candidates, [], {});
      expect(out).not.toBe(candidates);
    });
  });
});
