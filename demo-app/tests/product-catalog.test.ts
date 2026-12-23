import { describe, it, expect } from "vitest";
import {
  createProduct,
  filterProductsByCategory,
  filterProductsByPriceRange,
  getProductSkuPrefix,
} from "../src/product-catalog.js";
import type { Money, Product } from "../src/types.js";

const usd = (amount: number): Money => ({ currency: "USD", amount });

const makeProduct = (overrides: Partial<Product> = {}): Product => ({
  id: "p-1",
  sku: "ABC123",
  name: "Widget",
  description: "A widget",
  price: usd(10),
  category: "tools",
  weightKg: 1,
  ...overrides,
});

describe("createProduct", () => {
  it("returns a product with uppercased SKU and lowercased category", () => {
    const price = usd(25);
    const product = createProduct("id-1", "abc-123", "Hammer", "Steel hammer", price, "HARDWARE", 1.5);

    expect(product).toEqual({
      id: "id-1",
      sku: "ABC-123",
      name: "Hammer",
      description: "Steel hammer",
      price,
      category: "hardware",
      weightKg: 1.5,
    });
    expect(product.price).toBe(price);
  });

  it("keeps name and description unchanged", () => {
    const product = createProduct("id-2", "sku", "MixedCase Name", "Some Description", usd(1), "misc", 0);

    expect(product.name).toBe("MixedCase Name");
    expect(product.description).toBe("Some Description");
  });

  it("accepts an empty description and category", () => {
    const product = createProduct("id-3", "sku", "Name", "", usd(0), "", 0);

    expect(product.description).toBe("");
    expect(product.category).toBe("");
  });

  it("accepts a zero price and a zero weight", () => {
    const product = createProduct("id-4", "sku", "Free", "Free item", usd(0), "misc", 0);

    expect(product.price.amount).toBe(0);
    expect(product.weightKg).toBe(0);
  });

  it("throws when id is empty", () => {
    expect(() => createProduct("", "sku", "Name", "d", usd(1), "c", 1)).toThrow(
      "Product ID, SKU, and Name are required",
    );
  });

  it("throws when sku is empty", () => {
    expect(() => createProduct("id", "", "Name", "d", usd(1), "c", 1)).toThrow(
      "Product ID, SKU, and Name are required",
    );
  });

  it("throws when name is empty", () => {
    expect(() => createProduct("id", "sku", "", "d", usd(1), "c", 1)).toThrow(
      "Product ID, SKU, and Name are required",
    );
  });

  it("throws when the price amount is negative", () => {
    expect(() => createProduct("id", "sku", "Name", "d", usd(-0.01), "c", 1)).toThrow(
      "Product price cannot be negative",
    );
  });

  it("throws when the weight is negative", () => {
    expect(() => createProduct("id", "sku", "Name", "d", usd(1), "c", -1)).toThrow(
      "Product weight cannot be negative",
    );
  });

  it("checks required fields before price and weight", () => {
    expect(() => createProduct("", "sku", "Name", "d", usd(-1), "c", -1)).toThrow(
      "Product ID, SKU, and Name are required",
    );
  });

  it("checks price before weight", () => {
    expect(() => createProduct("id", "sku", "Name", "d", usd(-1), "c", -1)).toThrow(
      "Product price cannot be negative",
    );
  });
});

describe("filterProductsByCategory", () => {
  const products: ReadonlyArray<Product> = [
    makeProduct({ id: "1", category: "tools" }),
    makeProduct({ id: "2", category: "garden" }),
    makeProduct({ id: "3", category: "tools" }),
  ];

  it("returns only products in the given category", () => {
    const result = filterProductsByCategory(products, "tools");

    expect(result.map((p) => p.id)).toEqual(["1", "3"]);
  });

  it("matches the category case-insensitively", () => {
    const result = filterProductsByCategory(products, "TOOLS");

    expect(result.map((p) => p.id)).toEqual(["1", "3"]);
  });

  it("returns an empty array when no product matches", () => {
    expect(filterProductsByCategory(products, "electronics")).toEqual([]);
  });

  it("returns an empty array for an empty input list", () => {
    expect(filterProductsByCategory([], "tools")).toEqual([]);
  });

  it("does not mutate the input array", () => {
    const copy = [...products];

    filterProductsByCategory(products, "tools");

    expect(products).toEqual(copy);
  });

  it("throws when the products array is null", () => {
    expect(() =>
      filterProductsByCategory(null as unknown as ReadonlyArray<Product>, "tools"),
    ).toThrow("Products array required");
  });
});

describe("filterProductsByPriceRange", () => {
  const products: ReadonlyArray<Product> = [
    makeProduct({ id: "low", price: usd(5) }),
    makeProduct({ id: "mid", price: usd(50) }),
    makeProduct({ id: "high", price: usd(100) }),
  ];

  it("returns products whose price lies within the range", () => {
    const result = filterProductsByPriceRange(products, 10, 60);

    expect(result.map((p) => p.id)).toEqual(["mid"]);
  });

  it("includes products priced exactly at the min and max bounds", () => {
    const result = filterProductsByPriceRange(products, 5, 100);

    expect(result.map((p) => p.id)).toEqual(["low", "mid", "high"]);
  });

  it("allows min equal to max and returns exact matches", () => {
    const result = filterProductsByPriceRange(products, 50, 50);

    expect(result.map((p) => p.id)).toEqual(["mid"]);
  });

  it("allows a zero minimum", () => {
    const free = makeProduct({ id: "free", price: usd(0) });

    const result = filterProductsByPriceRange([free, ...products], 0, 5);

    expect(result.map((p) => p.id)).toEqual(["free", "low"]);
  });

  it("returns an empty array when no product is in range", () => {
    expect(filterProductsByPriceRange(products, 200, 300)).toEqual([]);
  });

  it("returns an empty array for an empty input list", () => {
    expect(filterProductsByPriceRange([], 0, 10)).toEqual([]);
  });

  it("throws when the products array is null", () => {
    expect(() =>
      filterProductsByPriceRange(null as unknown as ReadonlyArray<Product>, 0, 10),
    ).toThrow("Products array required");
  });

  it("throws when min is negative", () => {
    expect(() => filterProductsByPriceRange(products, -1, 10)).toThrow("Invalid price range");
  });

  it("throws when max is negative", () => {
    expect(() => filterProductsByPriceRange(products, 0, -1)).toThrow("Invalid price range");
  });

  it("throws when min is greater than max", () => {
    expect(() => filterProductsByPriceRange(products, 20, 10)).toThrow("Invalid price range");
  });
});

describe("getProductSkuPrefix", () => {
  it("returns the first three characters uppercased", () => {
    expect(getProductSkuPrefix("abc-123")).toBe("ABC");
  });

  it("returns the whole SKU when it is exactly three characters", () => {
    expect(getProductSkuPrefix("xyz")).toBe("XYZ");
  });

  it("ignores characters after the first three", () => {
    expect(getProductSkuPrefix("PRD9999999")).toBe("PRD");
  });

  it("throws when the SKU is empty", () => {
    expect(() => getProductSkuPrefix("")).toThrow("Invalid SKU");
  });

  it("throws when the SKU is shorter than three characters", () => {
    expect(() => getProductSkuPrefix("ab")).toThrow("Invalid SKU");
  });

  it("throws when the SKU is null", () => {
    expect(() => getProductSkuPrefix(null as unknown as string)).toThrow("Invalid SKU");
  });
});
