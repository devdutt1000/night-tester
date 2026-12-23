import { describe, it, expect } from "vitest";
import {
  calculatePickSequence,
  validatePickListItem,
  groupPickListByBin,
} from "../src/warehouse-picklist-ordering.js";
import type { PickListItem } from "../src/warehouse-types.js";

function makeItem(overrides: Partial<PickListItem> = {}): PickListItem {
  return {
    itemId: "ITEM-1",
    sku: "SKU-1",
    quantity: 1,
    binId: "BIN-A",
    sequence: 1,
    ...overrides,
  };
}

describe("calculatePickSequence", () => {
  it("throws when the items list is null", () => {
    expect(() => calculatePickSequence(null as unknown as PickListItem[])).toThrow(
      "Items list required",
    );
  });

  it("throws when the items list is undefined", () => {
    expect(() => calculatePickSequence(undefined as unknown as PickListItem[])).toThrow(
      "Items list required",
    );
  });

  it("returns an empty array for an empty input", () => {
    expect(calculatePickSequence([])).toEqual([]);
  });

  it("sorts by binId first and sequence second", () => {
    const items = [
      makeItem({ itemId: "A2", binId: "BIN-B", sequence: 1 }),
      makeItem({ itemId: "B1", binId: "BIN-A", sequence: 2 }),
      makeItem({ itemId: "C1", binId: "BIN-A", sequence: 1 }),
    ];
    const result = calculatePickSequence(items);
    expect(result.map((i) => i.itemId)).toEqual(["C1", "B1", "A2"]);
  });

  it("orders bins with localeCompare semantics", () => {
    const items = [
      makeItem({ itemId: "Z", binId: "bin-z" }),
      makeItem({ itemId: "A", binId: "bin-a" }),
    ];
    const result = calculatePickSequence(items);
    expect(result.map((i) => i.itemId)).toEqual(["A", "Z"]);
  });

  it("returns a new array and does not mutate the input order", () => {
    const items = [
      makeItem({ itemId: "2", binId: "BIN-B" }),
      makeItem({ itemId: "1", binId: "BIN-A" }),
    ];
    const snapshot = [...items];
    const result = calculatePickSequence(items);
    expect(result).not.toBe(items);
    expect(items).toEqual(snapshot);
    expect(result.map((i) => i.itemId)).toEqual(["1", "2"]);
  });

  it("keeps all items, including duplicates, without validating them", () => {
    const dup = makeItem({ itemId: "D", binId: "BIN-A", sequence: 3 });
    const result = calculatePickSequence([dup, dup]);
    expect(result).toHaveLength(2);
  });
});

describe("validatePickListItem", () => {
  it("throws when the item is null", () => {
    expect(() => validatePickListItem(null as unknown as PickListItem)).toThrow(
      "Item required",
    );
  });

  it("throws when the item is undefined", () => {
    expect(() => validatePickListItem(undefined as unknown as PickListItem)).toThrow(
      "Item required",
    );
  });

  it("throws when the sku is empty", () => {
    expect(() => validatePickListItem(makeItem({ sku: "" }))).toThrow(
      "SKU cannot be empty",
    );
  });

  it("throws when the sku is whitespace only", () => {
    expect(() => validatePickListItem(makeItem({ sku: "   " }))).toThrow(
      "SKU cannot be empty",
    );
  });

  it("throws when the sku is missing", () => {
    expect(() =>
      validatePickListItem(makeItem({ sku: undefined as unknown as string })),
    ).toThrow("SKU cannot be empty");
  });

  it("throws when the quantity is zero", () => {
    expect(() => validatePickListItem(makeItem({ quantity: 0 }))).toThrow(
      "Pick quantity must be positive",
    );
  });

  it("throws when the quantity is negative", () => {
    expect(() => validatePickListItem(makeItem({ quantity: -3 }))).toThrow(
      "Pick quantity must be positive",
    );
  });

  it("returns true for a valid item", () => {
    expect(validatePickListItem(makeItem({ sku: "SKU-9", quantity: 2 }))).toBe(true);
  });
});

describe("groupPickListByBin", () => {
  it("throws when the items list is null", () => {
    expect(() => groupPickListByBin(null as unknown as PickListItem[])).toThrow(
      "Items list required",
    );
  });

  it("throws when the items list is undefined", () => {
    expect(() => groupPickListByBin(undefined as unknown as PickListItem[])).toThrow(
      "Items list required",
    );
  });

  it("returns an empty object for an empty input", () => {
    expect(groupPickListByBin([])).toEqual({});
  });

  it("groups items under their binId", () => {
    const a1 = makeItem({ itemId: "A1", binId: "BIN-A" });
    const b1 = makeItem({ itemId: "B1", binId: "BIN-B" });
    const a2 = makeItem({ itemId: "A2", binId: "BIN-A" });
    const result = groupPickListByBin([a1, b1, a2]);
    expect(Object.keys(result).sort()).toEqual(["BIN-A", "BIN-B"]);
    expect(result["BIN-A"]).toEqual([a1, a2]);
    expect(result["BIN-B"]).toEqual([b1]);
  });

  it("propagates validation errors from invalid items", () => {
    expect(() => groupPickListByBin([makeItem({ sku: "" })])).toThrow(
      "SKU cannot be empty",
    );
    expect(() => groupPickListByBin([makeItem({ quantity: 0 })])).toThrow(
      "Pick quantity must be positive",
    );
  });

  it("throws when an item in the list is null", () => {
    expect(() =>
      groupPickListByBin([makeItem(), null as unknown as PickListItem]),
    ).toThrow("Item required");
  });
});
