import { describe, it, expect } from "vitest";
import {
  prioritizePickListUrgency,
  filterExpressPickItems,
  validatePickSequenceContinuity,
} from "../src/warehouse-picklist-priority.js";
import type { PickListItem } from "../src/warehouse-types.js";

function makeItem(overrides: Partial<PickListItem> = {}): PickListItem {
  return {
    itemId: "ITEM-1",
    sku: "STD-1",
    quantity: 1,
    binId: "BIN-A",
    sequence: 1,
    ...overrides,
  };
}

describe("prioritizePickListUrgency", () => {
  it("throws when the items list is null", () => {
    expect(() =>
      prioritizePickListUrgency(null as unknown as PickListItem[], ["EX-"]),
    ).toThrow("Items required");
  });

  it("throws when the items list is undefined", () => {
    expect(() =>
      prioritizePickListUrgency(undefined as unknown as PickListItem[], ["EX-"]),
    ).toThrow("Items required");
  });

  it("throws when the express prefixes are null", () => {
    expect(() =>
      prioritizePickListUrgency([makeItem()], null as unknown as string[]),
    ).toThrow("Express prefixes required");
  });

  it("throws when the express prefixes are undefined", () => {
    expect(() =>
      prioritizePickListUrgency([makeItem()], undefined as unknown as string[]),
    ).toThrow("Express prefixes required");
  });

  it("returns an empty array for an empty items list", () => {
    expect(prioritizePickListUrgency([], ["EX-"])).toEqual([]);
  });

  it("places express items before standard items regardless of sequence", () => {
    const items = [
      makeItem({ itemId: "STD", sku: "STD-1", sequence: 1 }),
      makeItem({ itemId: "EXP", sku: "EX-1", sequence: 9 }),
    ];
    const result = prioritizePickListUrgency(items, ["EX-"]);
    expect(result.map((i) => i.itemId)).toEqual(["EXP", "STD"]);
  });

  it("sorts by sequence within the express group and within the standard group", () => {
    const items = [
      makeItem({ itemId: "S3", sku: "STD-3", sequence: 3 }),
      makeItem({ itemId: "E2", sku: "EX-2", sequence: 2 }),
      makeItem({ itemId: "S1", sku: "STD-1", sequence: 1 }),
      makeItem({ itemId: "E1", sku: "EX-1", sequence: 1 }),
    ];
    const result = prioritizePickListUrgency(items, ["EX-"]);
    expect(result.map((i) => i.itemId)).toEqual(["E1", "E2", "S1", "S3"]);
  });

  it("matches an item when any one of several prefixes matches", () => {
    const items = [
      makeItem({ itemId: "STD", sku: "STD-1", sequence: 1 }),
      makeItem({ itemId: "RUSH", sku: "RUSH-7", sequence: 5 }),
      makeItem({ itemId: "EXP", sku: "EX-2", sequence: 4 }),
    ];
    const result = prioritizePickListUrgency(items, ["EX-", "RUSH-"]);
    expect(result.map((i) => i.itemId)).toEqual(["EXP", "RUSH", "STD"]);
  });

  it("treats every item as standard when there are no express prefixes", () => {
    const items = [
      makeItem({ itemId: "B", sku: "EX-1", sequence: 2 }),
      makeItem({ itemId: "A", sku: "STD-1", sequence: 1 }),
    ];
    const result = prioritizePickListUrgency(items, []);
    expect(result.map((i) => i.itemId)).toEqual(["A", "B"]);
  });

  it("matches prefixes case-sensitively", () => {
    const items = [
      makeItem({ itemId: "LOWER", sku: "ex-1", sequence: 1 }),
      makeItem({ itemId: "UPPER", sku: "EX-1", sequence: 2 }),
    ];
    const result = prioritizePickListUrgency(items, ["EX-"]);
    expect(result.map((i) => i.itemId)).toEqual(["UPPER", "LOWER"]);
  });

  it("returns a new array and does not mutate the input order", () => {
    const items = [
      makeItem({ itemId: "S", sku: "STD-1", sequence: 1 }),
      makeItem({ itemId: "E", sku: "EX-1", sequence: 2 }),
    ];
    const snapshot = [...items];
    const result = prioritizePickListUrgency(items, ["EX-"]);
    expect(result).not.toBe(items);
    expect(items).toEqual(snapshot);
    expect(result.map((i) => i.itemId)).toEqual(["E", "S"]);
  });

  it("keeps all items, including duplicates", () => {
    const dup = makeItem({ itemId: "D", sku: "EX-1", sequence: 1 });
    const result = prioritizePickListUrgency([dup, dup], ["EX-"]);
    expect(result).toHaveLength(2);
  });
});

describe("filterExpressPickItems", () => {
  it("throws when the items list is null", () => {
    expect(() =>
      filterExpressPickItems(null as unknown as PickListItem[], ["EX-"]),
    ).toThrow("Items and prefixes required");
  });

  it("throws when the items list is undefined", () => {
    expect(() =>
      filterExpressPickItems(undefined as unknown as PickListItem[], ["EX-"]),
    ).toThrow("Items and prefixes required");
  });

  it("throws when the express prefixes are null", () => {
    expect(() =>
      filterExpressPickItems([makeItem()], null as unknown as string[]),
    ).toThrow("Items and prefixes required");
  });

  it("throws when the express prefixes are undefined", () => {
    expect(() =>
      filterExpressPickItems([makeItem()], undefined as unknown as string[]),
    ).toThrow("Items and prefixes required");
  });

  it("returns an empty array for an empty items list", () => {
    expect(filterExpressPickItems([], ["EX-"])).toEqual([]);
  });

  it("returns only items whose sku starts with an express prefix", () => {
    const express = makeItem({ itemId: "E", sku: "EX-9" });
    const standard = makeItem({ itemId: "S", sku: "STD-9" });
    const result = filterExpressPickItems([standard, express], ["EX-"]);
    expect(result).toEqual([express]);
  });

  it("returns an empty array when no prefixes are given", () => {
    const items = [makeItem({ sku: "EX-1" }), makeItem({ sku: "STD-1" })];
    expect(filterExpressPickItems(items, [])).toEqual([]);
  });

  it("keeps items matching any of several prefixes, in input order", () => {
    const a = makeItem({ itemId: "A", sku: "RUSH-1", sequence: 9 });
    const b = makeItem({ itemId: "B", sku: "STD-1", sequence: 1 });
    const c = makeItem({ itemId: "C", sku: "EX-1", sequence: 5 });
    const result = filterExpressPickItems([a, b, c], ["EX-", "RUSH-"]);
    expect(result.map((i) => i.itemId)).toEqual(["A", "C"]);
  });

  it("does not reorder items by sequence", () => {
    const hi = makeItem({ itemId: "HI", sku: "EX-1", sequence: 7 });
    const lo = makeItem({ itemId: "LO", sku: "EX-2", sequence: 1 });
    const result = filterExpressPickItems([hi, lo], ["EX-"]);
    expect(result.map((i) => i.itemId)).toEqual(["HI", "LO"]);
  });

  it("does not match a sku that merely contains the prefix", () => {
    const item = makeItem({ sku: "EX-1" });
    const embedded = makeItem({ itemId: "MID", sku: "EXTRA-EX-1" });
    const result = filterExpressPickItems([embedded, item], ["EX-"]);
    expect(result).toEqual([item]);
  });

  it("returns a new array and does not mutate the input", () => {
    const items = [makeItem({ sku: "EX-1" }), makeItem({ sku: "STD-1" })];
    const snapshot = [...items];
    const result = filterExpressPickItems(items, ["EX-"]);
    expect(result).not.toBe(items);
    expect(items).toEqual(snapshot);
  });
});

describe("validatePickSequenceContinuity", () => {
  it("throws when the items list is null", () => {
    expect(() =>
      validatePickSequenceContinuity(null as unknown as PickListItem[]),
    ).toThrow("Items required");
  });

  it("throws when the items list is undefined", () => {
    expect(() =>
      validatePickSequenceContinuity(undefined as unknown as PickListItem[]),
    ).toThrow("Items required");
  });

  it("returns true for an empty items list", () => {
    expect(validatePickSequenceContinuity([])).toBe(true);
  });

  it("returns true for a single item with a non-negative sequence", () => {
    expect(validatePickSequenceContinuity([makeItem({ sequence: 0 })])).toBe(true);
  });

  it("returns true for consecutive sequences", () => {
    const items = [
      makeItem({ itemId: "1", sequence: 1 }),
      makeItem({ itemId: "2", sequence: 2 }),
      makeItem({ itemId: "3", sequence: 3 }),
    ];
    expect(validatePickSequenceContinuity(items)).toBe(true);
  });

  it("returns true for sequences with gaps, since only negatives are rejected", () => {
    const items = [
      makeItem({ itemId: "1", sequence: 1 }),
      makeItem({ itemId: "5", sequence: 5 }),
    ];
    expect(validatePickSequenceContinuity(items)).toBe(true);
  });

  it("returns true for unsorted input with non-negative sequences", () => {
    const items = [
      makeItem({ itemId: "3", sequence: 3 }),
      makeItem({ itemId: "1", sequence: 1 }),
      makeItem({ itemId: "0", sequence: 0 }),
    ];
    expect(validatePickSequenceContinuity(items)).toBe(true);
  });

  it("returns false when any item has a negative sequence", () => {
    const items = [
      makeItem({ itemId: "1", sequence: 1 }),
      makeItem({ itemId: "neg", sequence: -1 }),
    ];
    expect(validatePickSequenceContinuity(items)).toBe(false);
  });

  it("returns false for a single item with a negative sequence", () => {
    expect(validatePickSequenceContinuity([makeItem({ sequence: -5 })])).toBe(false);
  });

  it("does not mutate the input order", () => {
    const items = [
      makeItem({ itemId: "3", sequence: 3 }),
      makeItem({ itemId: "1", sequence: 1 }),
    ];
    const snapshot = [...items];
    validatePickSequenceContinuity(items);
    expect(items).toEqual(snapshot);
  });
});
