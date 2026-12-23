import { describe, it, expect } from "vitest";
import {
  recommendProducts,
  scoreProductRecommendation,
  sortRecommendationsByScore,
  getBundleRecommendation,
} from "../src/recommendations.js";
import type { Money, Product } from "../src/types.js";

const usd = (amount: number): Money => ({ currency: "USD", amount });

const makeProduct = (overrides: Partial<Product> = {}): Product => ({
  id: "p-1",
  sku: "SKU-000",
  name: "Generic",
  description: "Plain item",
  price: usd(10),
  category: "misc",
  weightKg: 1,
  ...overrides,
});

describe("recommendProducts", () => {
  const base = makeProduct({ id: "base", category: "tools" });
  const toolA = makeProduct({ id: "a", category: "tools" });
  const toolB = makeProduct({ id: "b", category: "tools" });
  const gadgetC = makeProduct({ id: "c", category: "gadgets" });
  const gadgetD = makeProduct({ id: "d", category: "gadgets" });

  it("throws when the current product is missing", () => {
    expect(() =>
      recommendProducts(undefined as unknown as Product, [toolA]),
    ).toThrow("Current product and catalog required");
    expect(() => recommendProducts(null as unknown as Product, [toolA])).toThrow(
      "Current product and catalog required",
    );
  });

  it("throws when the catalog is missing", () => {
    expect(() =>
      recommendProducts(base, undefined as unknown as ReadonlyArray<Product>),
    ).toThrow("Current product and catalog required");
    expect(() =>
      recommendProducts(base, null as unknown as ReadonlyArray<Product>),
    ).toThrow("Current product and catalog required");
  });

  it("throws when the limit is zero or negative", () => {
    expect(() => recommendProducts(base, [toolA], 0)).toThrow("Limit must be positive");
    expect(() => recommendProducts(base, [toolA], -1)).toThrow("Limit must be positive");
  });

  it("returns an empty array for an empty catalog", () => {
    expect(recommendProducts(base, [])).toEqual([]);
  });

  it("excludes the current product from the results", () => {
    const result = recommendProducts(base, [base, toolA, gadgetC]);
    expect(result.map((p) => p.id)).not.toContain("base");
    expect(result.map((p) => p.id)).toEqual(["a", "c"]);
  });

  it("lists same-category products before other categories", () => {
    const result = recommendProducts(base, [gadgetC, toolA, gadgetD, toolB], 10);
    expect(result.map((p) => p.id)).toEqual(["a", "b", "c", "d"]);
  });

  it("preserves catalog order within each category group", () => {
    const result = recommendProducts(base, [toolB, gadgetD, toolA, gadgetC], 10);
    expect(result.map((p) => p.id)).toEqual(["b", "a", "d", "c"]);
  });

  it("defaults the limit to 3", () => {
    const result = recommendProducts(base, [toolA, toolB, gadgetC, gadgetD]);
    expect(result).toHaveLength(3);
    expect(result.map((p) => p.id)).toEqual(["a", "b", "c"]);
  });

  it("honours an explicit limit", () => {
    const result = recommendProducts(base, [toolA, toolB, gadgetC, gadgetD], 1);
    expect(result.map((p) => p.id)).toEqual(["a"]);
  });

  it("returns all candidates when the limit exceeds the number available", () => {
    const result = recommendProducts(base, [toolA, gadgetC], 10);
    expect(result.map((p) => p.id)).toEqual(["a", "c"]);
  });

  it("returns an empty array when the catalog only contains the current product", () => {
    expect(recommendProducts(base, [base])).toEqual([]);
  });

  it("does not mutate the catalog", () => {
    const catalog = [gadgetC, toolA, base];
    const snapshot = [...catalog];
    recommendProducts(base, catalog);
    expect(catalog).toEqual(snapshot);
  });
});

describe("scoreProductRecommendation", () => {
  const base = makeProduct({ category: "tools", price: usd(100) });

  it("returns 0 when the base product is missing", () => {
    expect(scoreProductRecommendation(undefined as unknown as Product, base)).toBe(0);
    expect(scoreProductRecommendation(null as unknown as Product, base)).toBe(0);
  });

  it("returns 0 when the candidate is missing", () => {
    expect(scoreProductRecommendation(base, undefined as unknown as Product)).toBe(0);
    expect(scoreProductRecommendation(base, null as unknown as Product)).toBe(0);
  });

  it("awards 80 for same category and a price difference under 20", () => {
    const candidate = makeProduct({ category: "tools", price: usd(100) });
    expect(scoreProductRecommendation(base, candidate)).toBe(80);
  });

  it("awards 50 for same category when the price difference is 20 or more", () => {
    const near = makeProduct({ category: "tools", price: usd(120) });
    const far = makeProduct({ category: "tools", price: usd(200) });
    expect(scoreProductRecommendation(base, near)).toBe(65);
    expect(scoreProductRecommendation(base, far)).toBe(50);
  });

  it("awards 0 for a different category with a price difference of 50 or more", () => {
    const candidate = makeProduct({ category: "gadgets", price: usd(150) });
    expect(scoreProductRecommendation(base, candidate)).toBe(0);
  });

  it("awards 30 for a different category with a price difference under 20", () => {
    const candidate = makeProduct({ category: "gadgets", price: usd(90) });
    expect(scoreProductRecommendation(base, candidate)).toBe(30);
  });

  it("applies the price band boundaries exactly", () => {
    // diff 19 -> +30, diff 20 -> +15, diff 49 -> +15, diff 50 -> +0
    const diff = (amount: number) =>
      scoreProductRecommendation(base, makeProduct({ category: "gadgets", price: usd(amount) }));
    expect(diff(119)).toBe(30);
    expect(diff(120)).toBe(15);
    expect(diff(149)).toBe(15);
    expect(diff(150)).toBe(0);
  });

  it("treats the price difference symmetrically", () => {
    const cheaper = makeProduct({ category: "gadgets", price: usd(70) });
    const pricier = makeProduct({ category: "gadgets", price: usd(130) });
    expect(scoreProductRecommendation(base, cheaper)).toBe(15);
    expect(scoreProductRecommendation(base, pricier)).toBe(15);
  });

  it("scores an identical-price same-category product at the maximum of 80", () => {
    expect(scoreProductRecommendation(base, base)).toBe(80);
  });
});

describe("sortRecommendationsByScore", () => {
  const base = makeProduct({ id: "base", category: "tools", price: usd(100) });
  const sameNear = makeProduct({ id: "near", category: "tools", price: usd(105) }); // 80
  const sameFar = makeProduct({ id: "far", category: "tools", price: usd(200) }); // 50
  const otherNear = makeProduct({ id: "other-near", category: "gadgets", price: usd(110) }); // 30
  const otherFar = makeProduct({ id: "other-far", category: "gadgets", price: usd(400) }); // 0

  it("returns an empty array for no candidates", () => {
    expect(sortRecommendationsByScore(base, [])).toEqual([]);
  });

  it("orders candidates by score, highest first", () => {
    const result = sortRecommendationsByScore(base, [otherFar, sameFar, otherNear, sameNear]);
    expect(result.map((p) => p.id)).toEqual(["near", "far", "other-near", "other-far"]);
  });

  it("keeps the original order for candidates with equal scores", () => {
    const tieA = makeProduct({ id: "tie-a", category: "tools", price: usd(100) });
    const tieB = makeProduct({ id: "tie-b", category: "tools", price: usd(100) });
    const result = sortRecommendationsByScore(base, [tieB, tieA]);
    expect(result.map((p) => p.id)).toEqual(["tie-b", "tie-a"]);
  });

  it("does not mutate the candidates array", () => {
    const candidates = [otherFar, sameNear];
    sortRecommendationsByScore(base, candidates);
    expect(candidates.map((p) => p.id)).toEqual(["other-far", "near"]);
  });
});

describe("getBundleRecommendation", () => {
  const p1 = makeProduct({ id: "1" });
  const p2 = makeProduct({ id: "2" });
  const p3 = makeProduct({ id: "3" });

  it("returns the input unchanged when it is missing", () => {
    expect(getBundleRecommendation(undefined as unknown as ReadonlyArray<Product>)).toBeUndefined();
    expect(getBundleRecommendation(null as unknown as ReadonlyArray<Product>)).toBeNull();
  });

  it("returns the same empty array for an empty input", () => {
    const empty: ReadonlyArray<Product> = [];
    expect(getBundleRecommendation(empty)).toBe(empty);
  });

  it("returns the same single-item array when there is only one product", () => {
    const single = [p1];
    expect(getBundleRecommendation(single)).toBe(single);
  });

  it("returns the first two products when there are more than two", () => {
    expect(getBundleRecommendation([p1, p2, p3]).map((p) => p.id)).toEqual(["1", "2"]);
  });

  it("returns exactly two products when there are two", () => {
    expect(getBundleRecommendation([p1, p2]).map((p) => p.id)).toEqual(["1", "2"]);
  });

  it("does not mutate the input array", () => {
    const products = [p1, p2, p3];
    getBundleRecommendation(products);
    expect(products).toHaveLength(3);
  });
});
