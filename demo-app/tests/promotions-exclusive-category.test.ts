import { describe, it, expect } from "vitest";
import {
  evaluateExclusiveCategoryExclusion,
  validateRestrictedCategoryItems,
  filterNonRestrictedItems
} from "../src/promotions-exclusive-category.js";
import { CartItem, PromotionResult } from "../src/promotions-types.js";

describe("promotions-exclusive-category", () => {
  const makeItem = (productId: string, categoryId: string): CartItem => ({
    productId,
    categoryId,
    quantity: 1,
    unitPrice: 10,
    attributes: {}
  });

  const makeResult = (promotionId: string, discountAmount = 1): PromotionResult => ({
    promotionId,
    discountAmount,
    freeShipping: false,
    freeItemIds: [],
    message: `promo ${promotionId}`
  });

  describe("evaluateExclusiveCategoryExclusion", () => {
    it("throws when results is null", () => {
      expect(() =>
        evaluateExclusiveCategoryExclusion(null as unknown as PromotionResult[], [makeItem("p", "c1")], "c1")
      ).toThrow("Invalid exclusive category exclusion parameters");
    });

    it("throws when results is undefined", () => {
      expect(() =>
        evaluateExclusiveCategoryExclusion(undefined as unknown as PromotionResult[], [makeItem("p", "c1")], "c1")
      ).toThrow("Invalid exclusive category exclusion parameters");
    });

    it("throws when items is null", () => {
      expect(() =>
        evaluateExclusiveCategoryExclusion([makeResult("a")], null as unknown as CartItem[], "c1")
      ).toThrow("Invalid exclusive category exclusion parameters");
    });

    it("throws when items is undefined", () => {
      expect(() =>
        evaluateExclusiveCategoryExclusion([makeResult("a")], undefined as unknown as CartItem[], "c1")
      ).toThrow("Invalid exclusive category exclusion parameters");
    });

    it("throws when restrictedCategoryId is empty", () => {
      expect(() =>
        evaluateExclusiveCategoryExclusion([makeResult("a")], [makeItem("p", "c1")], "")
      ).toThrow("Invalid exclusive category exclusion parameters");
    });

    it("returns results unchanged when no item is in the restricted category", () => {
      const results = [makeResult("storewide-sale"), makeResult("general-promo"), makeResult("bogo")];
      const out = evaluateExclusiveCategoryExclusion(results, [makeItem("p", "other")], "c1");
      expect(out).toBe(results);
    });

    it("returns results unchanged when items is empty", () => {
      const results = [makeResult("storewide-sale")];
      const out = evaluateExclusiveCategoryExclusion(results, [], "c1");
      expect(out).toBe(results);
    });

    it("removes storewide promotions when a restricted item is present", () => {
      const out = evaluateExclusiveCategoryExclusion(
        [makeResult("storewide-sale"), makeResult("bogo")],
        [makeItem("p", "c1")],
        "c1"
      );
      expect(out.map((r) => r.promotionId)).toEqual(["bogo"]);
    });

    it("removes general promotions when a restricted item is present", () => {
      const out = evaluateExclusiveCategoryExclusion(
        [makeResult("general-discount"), makeResult("bogo")],
        [makeItem("p", "c1")],
        "c1"
      );
      expect(out.map((r) => r.promotionId)).toEqual(["bogo"]);
    });

    it("keeps promotions that match neither storewide nor general", () => {
      const out = evaluateExclusiveCategoryExclusion(
        [makeResult("bogo"), makeResult("bundle-deal")],
        [makeItem("p", "c1")],
        "c1"
      );
      expect(out.map((r) => r.promotionId)).toEqual(["bogo", "bundle-deal"]);
    });

    it("matches the storewide and general substrings anywhere in the promotion id", () => {
      const out = evaluateExclusiveCategoryExclusion(
        [makeResult("summer-storewide-2026"), makeResult("pre-general-x"), makeResult("keep")],
        [makeItem("p", "c1")],
        "c1"
      );
      expect(out.map((r) => r.promotionId)).toEqual(["keep"]);
    });

    it("is case-sensitive when matching storewide and general", () => {
      const out = evaluateExclusiveCategoryExclusion(
        [makeResult("STOREWIDE-sale"), makeResult("General")],
        [makeItem("p", "c1")],
        "c1"
      );
      expect(out.map((r) => r.promotionId)).toEqual(["STOREWIDE-sale", "General"]);
    });

    it("returns an empty array when every result is storewide or general", () => {
      const out = evaluateExclusiveCategoryExclusion(
        [makeResult("storewide"), makeResult("general")],
        [makeItem("p", "c1")],
        "c1"
      );
      expect(out).toEqual([]);
    });

    it("returns an empty array for empty results with a restricted item", () => {
      expect(evaluateExclusiveCategoryExclusion([], [makeItem("p", "c1")], "c1")).toEqual([]);
    });

    it("does not mutate the input results array", () => {
      const results = [makeResult("storewide-sale"), makeResult("bogo")];
      evaluateExclusiveCategoryExclusion(results, [makeItem("p", "c1")], "c1");
      expect(results.map((r) => r.promotionId)).toEqual(["storewide-sale", "bogo"]);
    });
  });

  describe("validateRestrictedCategoryItems", () => {
    it("throws when items is null", () => {
      expect(() =>
        validateRestrictedCategoryItems(null as unknown as CartItem[], "c1")
      ).toThrow("Invalid items or category");
    });

    it("throws when items is undefined", () => {
      expect(() =>
        validateRestrictedCategoryItems(undefined as unknown as CartItem[], "c1")
      ).toThrow("Invalid items or category");
    });

    it("throws when restrictedCategoryId is empty", () => {
      expect(() => validateRestrictedCategoryItems([makeItem("p", "c1")], "")).toThrow(
        "Invalid items or category"
      );
    });

    it("returns true when an item belongs to the restricted category", () => {
      expect(
        validateRestrictedCategoryItems([makeItem("p1", "other"), makeItem("p2", "c1")], "c1")
      ).toBe(true);
    });

    it("returns false when no item belongs to the restricted category", () => {
      expect(validateRestrictedCategoryItems([makeItem("p1", "x"), makeItem("p2", "y")], "c1")).toBe(false);
    });

    it("returns false for an empty items array", () => {
      expect(validateRestrictedCategoryItems([], "c1")).toBe(false);
    });

    it("matches categoryId case-sensitively", () => {
      expect(validateRestrictedCategoryItems([makeItem("p", "C1")], "c1")).toBe(false);
    });
  });

  describe("filterNonRestrictedItems", () => {
    it("throws when items is null", () => {
      expect(() => filterNonRestrictedItems(null as unknown as CartItem[], "c1")).toThrow(
        "Invalid parameters"
      );
    });

    it("throws when items is undefined", () => {
      expect(() => filterNonRestrictedItems(undefined as unknown as CartItem[], "c1")).toThrow(
        "Invalid parameters"
      );
    });

    it("throws when restrictedCategoryId is empty", () => {
      expect(() => filterNonRestrictedItems([makeItem("p", "c1")], "")).toThrow("Invalid parameters");
    });

    it("removes items in the restricted category", () => {
      const out = filterNonRestrictedItems(
        [makeItem("p1", "c1"), makeItem("p2", "other"), makeItem("p3", "c1")],
        "c1"
      );
      expect(out.map((i) => i.productId)).toEqual(["p2"]);
    });

    it("keeps all items when none are in the restricted category", () => {
      const items = [makeItem("p1", "x"), makeItem("p2", "y")];
      expect(filterNonRestrictedItems(items, "c1")).toEqual(items);
    });

    it("returns an empty array when every item is in the restricted category", () => {
      expect(filterNonRestrictedItems([makeItem("p1", "c1"), makeItem("p2", "c1")], "c1")).toEqual([]);
    });

    it("returns an empty array for empty items", () => {
      expect(filterNonRestrictedItems([], "c1")).toEqual([]);
    });

    it("returns a new array and leaves the input unchanged", () => {
      const items = [makeItem("p1", "c1"), makeItem("p2", "other")];
      const out = filterNonRestrictedItems(items, "c1");
      expect(out).not.toBe(items);
      expect(items).toHaveLength(2);
    });
  });
});
