import { describe, it, expect } from "vitest";
import {
  sortProducts,
  validateSortParameters,
  getDefaultSortField
} from "../src/sorting.js";
import type { SortField, SortOrder } from "../src/sorting.js";
import type { Product } from "../src/types.js";

function makeProduct(
  id: string,
  name: string,
  priceAmount: number,
  weightKg: number
): Product {
  return {
    id,
    sku: `SKU-${id}`,
    name,
    description: "",
    price: { currency: "USD", amount: priceAmount },
    category: "test",
    weightKg
  };
}

describe("sorting", () => {
  const apple = makeProduct("1", "Apple", 3, 0.5);
  const banana = makeProduct("2", "Banana", 1, 2.0);
  const cherry = makeProduct("3", "Cherry", 2, 1.25);
  const items: ReadonlyArray<Product> = [apple, banana, cherry];

  describe("sortProducts", () => {
    it("sorts by price ascending", () => {
      const result = sortProducts(items, "price", "asc");
      expect(result.map((p) => p.id)).toEqual(["2", "3", "1"]);
    });

    it("sorts by price descending", () => {
      const result = sortProducts(items, "price", "desc");
      expect(result.map((p) => p.id)).toEqual(["1", "3", "2"]);
    });

    it("sorts by name ascending using localeCompare", () => {
      const result = sortProducts(items, "name", "asc");
      expect(result.map((p) => p.name)).toEqual(["Apple", "Banana", "Cherry"]);
    });

    it("sorts by name descending", () => {
      const result = sortProducts(items, "name", "desc");
      expect(result.map((p) => p.name)).toEqual(["Cherry", "Banana", "Apple"]);
    });

    it("sorts by weight ascending", () => {
      const result = sortProducts(items, "weight", "asc");
      expect(result.map((p) => p.id)).toEqual(["1", "3", "2"]);
    });

    it("sorts by weight descending", () => {
      const result = sortProducts(items, "weight", "desc");
      expect(result.map((p) => p.id)).toEqual(["2", "3", "1"]);
    });

    it("treats any order other than 'asc' as descending", () => {
      const result = sortProducts(items, "price", "sideways" as SortOrder);
      expect(result.map((p) => p.id)).toEqual(["1", "3", "2"]);
    });

    it("returns a new array and leaves the input unchanged", () => {
      const input: Product[] = [apple, banana, cherry];
      const result = sortProducts(input, "price", "asc");
      expect(result).not.toBe(input);
      expect(input.map((p) => p.id)).toEqual(["1", "2", "3"]);
    });

    it("returns an empty array for empty input", () => {
      const result = sortProducts([], "name", "asc");
      expect(result).toEqual([]);
    });

    it("returns a single-element array unchanged", () => {
      const result = sortProducts([apple], "price", "desc");
      expect(result).toEqual([apple]);
    });

    it("keeps the original order of products with equal keys", () => {
      const a = makeProduct("a", "Same", 5, 1);
      const b = makeProduct("b", "Same", 5, 1);
      const c = makeProduct("c", "Same", 5, 1);
      const result = sortProducts([a, b, c], "price", "asc");
      expect(result.map((p) => p.id)).toEqual(["a", "b", "c"]);
    });

    it("throws when products is null", () => {
      expect(() =>
        sortProducts(null as unknown as ReadonlyArray<Product>, "price", "asc")
      ).toThrow("Products array required");
    });

    it("throws when products is undefined", () => {
      expect(() =>
        sortProducts(undefined as unknown as ReadonlyArray<Product>, "name", "asc")
      ).toThrow("Products array required");
    });

    it("throws for an unknown sort field when comparing two or more products", () => {
      expect(() =>
        sortProducts(items, "colour" as SortField, "asc")
      ).toThrow("Unknown sort field: colour");
    });

    it("does not throw for an unknown sort field when there is nothing to compare", () => {
      expect(() =>
        sortProducts([], "colour" as SortField, "asc")
      ).not.toThrow();
      expect(() =>
        sortProducts([apple], "colour" as SortField, "asc")
      ).not.toThrow();
    });
  });

  describe("validateSortParameters", () => {
    it("accepts every valid field and order combination", () => {
      for (const field of ["price", "name", "weight"]) {
        for (const order of ["asc", "desc"]) {
          expect(validateSortParameters(field, order)).toBe(true);
        }
      }
    });

    it("rejects an unknown field", () => {
      expect(validateSortParameters("colour", "asc")).toBe(false);
    });

    it("rejects an unknown order", () => {
      expect(validateSortParameters("price", "sideways")).toBe(false);
    });

    it("rejects an unknown field and order together", () => {
      expect(validateSortParameters("colour", "sideways")).toBe(false);
    });

    it("is case-sensitive", () => {
      expect(validateSortParameters("Price", "asc")).toBe(false);
      expect(validateSortParameters("price", "ASC")).toBe(false);
    });

    it("rejects empty strings", () => {
      expect(validateSortParameters("", "asc")).toBe(false);
      expect(validateSortParameters("price", "")).toBe(false);
    });
  });

  describe("getDefaultSortField", () => {
    it("returns 'name' as the default sort field", () => {
      expect(getDefaultSortField()).toBe("name");
    });

    it("returns a value that sortProducts accepts", () => {
      const field = getDefaultSortField();
      const result = sortProducts(items, field, "asc");
      expect(result.map((p) => p.name)).toEqual(["Apple", "Banana", "Cherry"]);
    });
  });
});
