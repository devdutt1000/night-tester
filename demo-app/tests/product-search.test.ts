import { describe, it, expect } from "vitest";
import {
  searchProductsByKeyword,
  rankSearchRelevance,
  sortSearchResultsByRelevance,
  highlightSearchMatch,
} from "../src/product-search.js";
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

describe("searchProductsByKeyword", () => {
  const hammer = makeProduct({ id: "p-1", sku: "HM-100", name: "Claw Hammer", description: "Steel head" });
  const drill = makeProduct({ id: "p-2", sku: "DR-200", name: "Power Drill", description: "Cordless hammer drill" });
  const saw = makeProduct({ id: "p-3", sku: "SW-300", name: "Hand Saw", description: "Fine toothed" });
  const catalog = [hammer, drill, saw];

  it("throws when the products array is missing", () => {
    expect(() => searchProductsByKeyword(undefined as unknown as ReadonlyArray<Product>, "x")).toThrow(
      "Products array required",
    );
    expect(() => searchProductsByKeyword(null as unknown as ReadonlyArray<Product>, "x")).toThrow(
      "Products array required",
    );
  });

  it("returns an empty array for an empty or whitespace-only keyword", () => {
    expect(searchProductsByKeyword(catalog, "")).toEqual([]);
    expect(searchProductsByKeyword(catalog, "   ")).toEqual([]);
  });

  it("returns an empty array when given an empty catalog", () => {
    expect(searchProductsByKeyword([], "hammer")).toEqual([]);
  });

  it("matches the name, description and sku case-insensitively", () => {
    expect(searchProductsByKeyword(catalog, "HAMMER")).toEqual([hammer, drill]);
    expect(searchProductsByKeyword(catalog, "toothed")).toEqual([saw]);
    expect(searchProductsByKeyword(catalog, "sw-300")).toEqual([saw]);
  });

  it("trims surrounding whitespace from the keyword before matching", () => {
    expect(searchProductsByKeyword(catalog, "  drill  ")).toEqual([drill]);
  });

  it("returns an empty array when nothing matches", () => {
    expect(searchProductsByKeyword(catalog, "wrench")).toEqual([]);
  });

  it("preserves the original catalog order in results", () => {
    const results = searchProductsByKeyword([saw, drill, hammer], "hammer");
    expect(results).toEqual([drill, hammer]);
  });
});

describe("rankSearchRelevance", () => {
  const product = makeProduct({ sku: "ABC123", name: "Blue Widget", description: "A widget for widgets" });

  it("returns 0 for an empty keyword", () => {
    expect(rankSearchRelevance(product, "")).toBe(0);
  });

  it("returns 0 when the keyword appears nowhere", () => {
    expect(rankSearchRelevance(product, "zebra")).toBe(0);
  });

  it("adds 10 when the name contains the keyword", () => {
    expect(rankSearchRelevance(product, "blue")).toBe(10);
  });

  it("adds 5 when only the description contains the keyword", () => {
    expect(rankSearchRelevance(product, "for")).toBe(5);
  });

  it("adds 20 only when the sku equals the keyword exactly", () => {
    expect(rankSearchRelevance(product, "abc123")).toBe(20);
  });

  it("does not add the sku bonus for a partial sku match", () => {
    expect(rankSearchRelevance(product, "abc")).toBe(0);
  });

  it("sums name, description and exact sku scores", () => {
    const exact = makeProduct({ sku: "widget", name: "Widget", description: "widget" });
    expect(rankSearchRelevance(exact, "widget")).toBe(10 + 5 + 20);
  });

  it("sums name and description scores without the sku bonus", () => {
    expect(rankSearchRelevance(product, "widget")).toBe(10 + 5);
  });

  it("matches case-insensitively", () => {
    expect(rankSearchRelevance(product, "WIDGET")).toBe(15);
  });

  it("does not trim the keyword before scoring", () => {
    expect(rankSearchRelevance(product, " blue ")).toBe(0);
  });
});

describe("sortSearchResultsByRelevance", () => {
  it("returns an empty array for an empty catalog", () => {
    expect(sortSearchResultsByRelevance([], "anything")).toEqual([]);
  });

  it("orders products by descending relevance score", () => {
    const descOnly = makeProduct({ id: "desc", sku: "X-1", name: "Other", description: "hammer" }); // 5
    const nameMatch = makeProduct({ id: "name", sku: "X-2", name: "Hammer", description: "tool" }); // 10
    const skuExact = makeProduct({ id: "sku", sku: "hammer", name: "Tool", description: "tool" }); // 20
    const none = makeProduct({ id: "none", sku: "X-3", name: "Saw", description: "tool" }); // 0

    const sorted = sortSearchResultsByRelevance([none, descOnly, nameMatch, skuExact], "hammer");
    expect(sorted.map(p => p.id)).toEqual(["sku", "name", "desc", "none"]);
  });

  it("keeps the original order for products with equal scores", () => {
    const a = makeProduct({ id: "a", name: "Hammer" });
    const b = makeProduct({ id: "b", name: "Hammer" });
    const c = makeProduct({ id: "c", name: "Hammer" });
    const sorted = sortSearchResultsByRelevance([a, b, c], "hammer");
    expect(sorted.map(p => p.id)).toEqual(["a", "b", "c"]);
  });

  it("leaves all products in original order when the keyword is empty", () => {
    const a = makeProduct({ id: "a", name: "Zeta" });
    const b = makeProduct({ id: "b", name: "Alpha" });
    const sorted = sortSearchResultsByRelevance([a, b], "");
    expect(sorted.map(p => p.id)).toEqual(["a", "b"]);
  });

  it("does not mutate the input array", () => {
    const low = makeProduct({ id: "low", name: "Other" });
    const high = makeProduct({ id: "high", name: "Hammer" });
    const input = [low, high];
    const sorted = sortSearchResultsByRelevance(input, "hammer");
    expect(input.map(p => p.id)).toEqual(["low", "high"]);
    expect(sorted).not.toBe(input);
    expect(sorted.map(p => p.id)).toEqual(["high", "low"]);
  });
});

describe("highlightSearchMatch", () => {
  it("returns the text unchanged when the keyword is empty", () => {
    expect(highlightSearchMatch("Claw Hammer", "")).toBe("Claw Hammer");
  });

  it("returns the text unchanged when the keyword is not present", () => {
    expect(highlightSearchMatch("Claw Hammer", "saw")).toBe("Claw Hammer");
  });

  it("wraps a single match in square brackets", () => {
    expect(highlightSearchMatch("Claw Hammer", "Hammer")).toBe("Claw [Hammer]");
  });

  it("wraps the match using the original casing of the text", () => {
    expect(highlightSearchMatch("Claw Hammer", "hammer")).toBe("Claw [Hammer]");
  });

  it("wraps every occurrence of the keyword", () => {
    expect(highlightSearchMatch("ab ab ab", "ab")).toBe("[ab] [ab] [ab]");
  });

  it("returns an empty string unchanged", () => {
    expect(highlightSearchMatch("", "x")).toBe("");
  });

  it("throws a SyntaxError for a keyword containing regex metacharacters (known limitation)", () => {
    // The keyword is interpolated into a RegExp without escaping, so "c++" is an invalid pattern.
    expect(() => highlightSearchMatch("learn c++ today", "c++")).toThrow(SyntaxError);
  });
});
