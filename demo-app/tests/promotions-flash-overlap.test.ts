import { describe, it, expect } from "vitest";
import {
  evaluateFlashExclusionOverlap,
  validateFlashOverlapCondition,
  filterFlashPromotionsOnly,
} from "../src/promotions-flash-overlap.js";
import type { PromotionResult } from "../src/promotions-types.js";

function makeResult(promotionId: string, overrides: Partial<PromotionResult> = {}): PromotionResult {
  return {
    promotionId,
    discountAmount: 10,
    freeShipping: false,
    freeItemIds: [],
    message: "promo",
    ...overrides,
  };
}

describe("evaluateFlashExclusionOverlap", () => {
  const results: PromotionResult[] = [
    makeResult("flash-1"),
    makeResult("bundle-2"),
    makeResult("birthday-3"),
    makeResult("coupon-4"),
  ];

  it("throws when results is null", () => {
    expect(() =>
      evaluateFlashExclusionOverlap(null as unknown as PromotionResult[], true, true)
    ).toThrow("Results array required");
  });

  it("throws when results is undefined", () => {
    expect(() =>
      evaluateFlashExclusionOverlap(undefined as unknown as PromotionResult[], false, false)
    ).toThrow("Results array required");
  });

  it("returns the same array unchanged when no flash sale is active", () => {
    const out = evaluateFlashExclusionOverlap(results, false, true);
    expect(out).toBe(results);
  });

  it("returns the same array unchanged when non-flash exclusion is off", () => {
    const out = evaluateFlashExclusionOverlap(results, true, false);
    expect(out).toBe(results);
  });

  it("returns the same array unchanged when both flags are off", () => {
    const out = evaluateFlashExclusionOverlap(results, false, false);
    expect(out).toBe(results);
  });

  it("keeps only flash and bundle promotions when active and excluding non-flash", () => {
    const out = evaluateFlashExclusionOverlap(results, true, true);
    expect(out.map(r => r.promotionId)).toEqual(["flash-1", "bundle-2"]);
  });

  it("returns an empty array when no promotion matches flash or bundle", () => {
    const out = evaluateFlashExclusionOverlap([makeResult("birthday-1")], true, true);
    expect(out).toEqual([]);
  });

  it("returns an empty array for an empty input when filtering", () => {
    expect(evaluateFlashExclusionOverlap([], true, true)).toEqual([]);
  });

  it("returns an empty array for an empty input when not filtering", () => {
    const empty: PromotionResult[] = [];
    expect(evaluateFlashExclusionOverlap(empty, false, true)).toBe(empty);
  });

  it("matches 'flash' or 'bundle' anywhere in the promotion id", () => {
    const out = evaluateFlashExclusionOverlap(
      [makeResult("summer-flash-deal"), makeResult("mega-bundle-x"), makeResult("flashbundle")],
      true,
      true
    );
    expect(out.map(r => r.promotionId)).toEqual(["summer-flash-deal", "mega-bundle-x", "flashbundle"]);
  });

  it("is case-sensitive when matching flash or bundle", () => {
    const out = evaluateFlashExclusionOverlap([makeResult("FLASH-1"), makeResult("Bundle-2")], true, true);
    expect(out).toEqual([]);
  });

  it("does not mutate the input array", () => {
    const copy = [...results];
    evaluateFlashExclusionOverlap(results, true, true);
    expect(results).toEqual(copy);
  });

  it("preserves the full result objects, not just ids", () => {
    const flash = makeResult("flash-9", { discountAmount: 42, message: "hot" });
    const out = evaluateFlashExclusionOverlap([flash, makeResult("coupon-1")], true, true);
    expect(out).toEqual([flash]);
    expect(out[0]).toBe(flash);
  });
});

describe("validateFlashOverlapCondition", () => {
  it("returns true only when flash is active and non-flash is present", () => {
    expect(validateFlashOverlapCondition(true, true)).toBe(true);
  });

  it("returns false when flash is active but no non-flash is present", () => {
    expect(validateFlashOverlapCondition(true, false)).toBe(false);
  });

  it("returns false when flash is inactive but non-flash is present", () => {
    expect(validateFlashOverlapCondition(false, true)).toBe(false);
  });

  it("returns false when neither condition holds", () => {
    expect(validateFlashOverlapCondition(false, false)).toBe(false);
  });
});

describe("filterFlashPromotionsOnly", () => {
  it("throws when results is null", () => {
    expect(() => filterFlashPromotionsOnly(null as unknown as PromotionResult[])).toThrow(
      "Results required"
    );
  });

  it("throws when results is undefined", () => {
    expect(() => filterFlashPromotionsOnly(undefined as unknown as PromotionResult[])).toThrow(
      "Results required"
    );
  });

  it("keeps only promotions whose id contains 'flash'", () => {
    const out = filterFlashPromotionsOnly([
      makeResult("flash-1"),
      makeResult("bundle-2"),
      makeResult("flash-extension-3"),
      makeResult("coupon-4"),
    ]);
    expect(out.map(r => r.promotionId)).toEqual(["flash-1", "flash-extension-3"]);
  });

  it("excludes bundle promotions even though the overlap filter keeps them", () => {
    const out = filterFlashPromotionsOnly([makeResult("bundle-1")]);
    expect(out).toEqual([]);
  });

  it("returns an empty array for an empty input", () => {
    expect(filterFlashPromotionsOnly([])).toEqual([]);
  });

  it("is case-sensitive when matching flash", () => {
    expect(filterFlashPromotionsOnly([makeResult("FLASH-1")])).toEqual([]);
  });

  it("does not mutate the input array", () => {
    const input = [makeResult("flash-1"), makeResult("coupon-2")];
    const copy = [...input];
    filterFlashPromotionsOnly(input);
    expect(input).toEqual(copy);
  });
});
