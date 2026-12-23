import { describe, it, expect } from "vitest";
import {
  checkStockAvailability,
  reserveStock,
  releaseStock,
  restockItem,
  isLowStock,
  type InventoryItem,
} from "../src/inventory.js";

function makeItem(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    productId: "sku-1",
    stock: 10,
    reserved: 0,
    ...overrides,
  };
}

describe("checkStockAvailability", () => {
  it("returns true when available stock exceeds the request", () => {
    expect(checkStockAvailability(makeItem({ stock: 10, reserved: 2 }), 3)).toBe(true);
  });

  it("returns true when available stock exactly equals the request", () => {
    expect(checkStockAvailability(makeItem({ stock: 10, reserved: 4 }), 6)).toBe(true);
  });

  it("returns false when the request exceeds available stock", () => {
    expect(checkStockAvailability(makeItem({ stock: 10, reserved: 4 }), 7)).toBe(false);
  });

  it("subtracts reserved units from stock before comparing", () => {
    expect(checkStockAvailability(makeItem({ stock: 10, reserved: 10 }), 1)).toBe(false);
  });

  it("returns false when reserved exceeds stock (negative available)", () => {
    expect(checkStockAvailability(makeItem({ stock: 5, reserved: 8 }), 1)).toBe(false);
  });

  it("throws when the requested quantity is zero", () => {
    expect(() => checkStockAvailability(makeItem(), 0)).toThrow(
      "Requested quantity must be positive",
    );
  });

  it("throws when the requested quantity is negative", () => {
    expect(() => checkStockAvailability(makeItem(), -1)).toThrow(
      "Requested quantity must be positive",
    );
  });
});

describe("reserveStock", () => {
  it("returns a new item with reserved increased and other fields preserved", () => {
    const item = makeItem({ stock: 10, reserved: 2 });
    const result = reserveStock(item, 3);

    expect(result).toEqual({ productId: "sku-1", stock: 10, reserved: 5 });
  });

  it("does not mutate the input item", () => {
    const item = makeItem({ stock: 10, reserved: 2 });
    const result = reserveStock(item, 3);

    expect(result).not.toBe(item);
    expect(item.reserved).toBe(2);
  });

  it("allows reserving exactly the available quantity", () => {
    const result = reserveStock(makeItem({ stock: 10, reserved: 4 }), 6);

    expect(result.reserved).toBe(10);
  });

  it("throws when the reservation exceeds available stock", () => {
    expect(() => reserveStock(makeItem({ stock: 10, reserved: 4 }), 7)).toThrow(
      "Insufficient stock available for reservation",
    );
  });

  it("propagates the positive-quantity error for a zero reservation", () => {
    expect(() => reserveStock(makeItem(), 0)).toThrow(
      "Requested quantity must be positive",
    );
  });
});

describe("releaseStock", () => {
  it("returns a new item with reserved decreased and other fields preserved", () => {
    const item = makeItem({ stock: 10, reserved: 5 });
    const result = releaseStock(item, 2);

    expect(result).toEqual({ productId: "sku-1", stock: 10, reserved: 3 });
  });

  it("does not mutate the input item", () => {
    const item = makeItem({ stock: 10, reserved: 5 });
    const result = releaseStock(item, 2);

    expect(result).not.toBe(item);
    expect(item.reserved).toBe(5);
  });

  it("allows releasing exactly the reserved quantity", () => {
    const result = releaseStock(makeItem({ stock: 10, reserved: 5 }), 5);

    expect(result.reserved).toBe(0);
  });

  it("throws when the quantity is zero", () => {
    expect(() => releaseStock(makeItem({ reserved: 5 }), 0)).toThrow(
      "Quantity to release must be positive",
    );
  });

  it("throws when the quantity is negative", () => {
    expect(() => releaseStock(makeItem({ reserved: 5 }), -2)).toThrow(
      "Quantity to release must be positive",
    );
  });

  it("throws when releasing more than is currently reserved", () => {
    expect(() => releaseStock(makeItem({ stock: 10, reserved: 3 }), 4)).toThrow(
      "Cannot release more than currently reserved",
    );
  });
});

describe("restockItem", () => {
  it("returns a new item with stock increased and other fields preserved", () => {
    const item = makeItem({ stock: 10, reserved: 3 });
    const result = restockItem(item, 5);

    expect(result).toEqual({ productId: "sku-1", stock: 15, reserved: 3 });
  });

  it("does not mutate the input item", () => {
    const item = makeItem({ stock: 10 });
    const result = restockItem(item, 5);

    expect(result).not.toBe(item);
    expect(item.stock).toBe(10);
  });

  it("throws when the restock quantity is zero", () => {
    expect(() => restockItem(makeItem(), 0)).toThrow(
      "Restock quantity must be positive",
    );
  });

  it("throws when the restock quantity is negative", () => {
    expect(() => restockItem(makeItem(), -3)).toThrow(
      "Restock quantity must be positive",
    );
  });
});

describe("isLowStock", () => {
  it("returns true when available stock is below the threshold", () => {
    expect(isLowStock(makeItem({ stock: 5, reserved: 0 }), 10)).toBe(true);
  });

  it("returns true when available stock equals the threshold", () => {
    expect(isLowStock(makeItem({ stock: 10, reserved: 0 }), 10)).toBe(true);
  });

  it("returns false when available stock is above the threshold", () => {
    expect(isLowStock(makeItem({ stock: 11, reserved: 0 }), 10)).toBe(false);
  });

  it("measures available stock (stock minus reserved), not raw stock", () => {
    expect(isLowStock(makeItem({ stock: 20, reserved: 15 }), 5)).toBe(true);
  });

  it("returns true for zero available stock with a zero threshold", () => {
    expect(isLowStock(makeItem({ stock: 4, reserved: 4 }), 0)).toBe(true);
  });

  it("accepts a zero threshold", () => {
    expect(isLowStock(makeItem({ stock: 1, reserved: 0 }), 0)).toBe(false);
  });

  it("throws when the threshold is negative", () => {
    expect(() => isLowStock(makeItem(), -1)).toThrow("Threshold cannot be negative");
  });
});
