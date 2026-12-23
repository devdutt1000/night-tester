import { describe, it, expect } from "vitest";
import {
  calculatePickZoneCoverage,
  validateMultiZonePickList,
  sortPickListByZone,
} from "../src/warehouse-picklist-zones.js";
import type { PickListItem } from "../src/warehouse-types.js";

function makeItem(overrides: Partial<PickListItem> = {}): PickListItem {
  return {
    itemId: "ITEM-1",
    sku: "SKU-1",
    quantity: 1,
    binId: "A-01",
    sequence: 1,
    ...overrides,
  };
}

describe("calculatePickZoneCoverage", () => {
  it("throws when the items list is null", () => {
    expect(() => calculatePickZoneCoverage(null as unknown as PickListItem[])).toThrow(
      "Items required",
    );
  });

  it("throws when the items list is undefined", () => {
    expect(() => calculatePickZoneCoverage(undefined as unknown as PickListItem[])).toThrow(
      "Items required",
    );
  });

  it("returns an empty array for an empty input", () => {
    expect(calculatePickZoneCoverage([])).toEqual([]);
  });

  it("returns the single zone for a single item", () => {
    expect(calculatePickZoneCoverage([makeItem({ binId: "C-12" })])).toEqual(["C"]);
  });

  it("uses the uppercased first character of each binId as the zone", () => {
    expect(calculatePickZoneCoverage([makeItem({ binId: "b-07" })])).toEqual(["B"]);
  });

  it("deduplicates zones shared by several bins", () => {
    const items = [
      makeItem({ itemId: "1", binId: "A-01" }),
      makeItem({ itemId: "2", binId: "A-22" }),
      makeItem({ itemId: "3", binId: "a-03" }),
    ];
    expect(calculatePickZoneCoverage(items)).toEqual(["A"]);
  });

  it("treats lowercase and uppercase zone prefixes as the same zone", () => {
    const items = [
      makeItem({ itemId: "1", binId: "d-01" }),
      makeItem({ itemId: "2", binId: "D-02" }),
    ];
    expect(calculatePickZoneCoverage(items)).toEqual(["D"]);
  });

  it("returns zones sorted with localeCompare semantics", () => {
    const items = [
      makeItem({ itemId: "1", binId: "C-01" }),
      makeItem({ itemId: "2", binId: "a-01" }),
      makeItem({ itemId: "3", binId: "B-01" }),
    ];
    expect(calculatePickZoneCoverage(items)).toEqual(["A", "B", "C"]);
  });

  it("throws when an item has an empty binId", () => {
    expect(() =>
      calculatePickZoneCoverage([makeItem({ binId: "" })]),
    ).toThrow("Bin ID required for zone determination");
  });

  it("throws when any item among several has a missing binId", () => {
    const items = [
      makeItem({ itemId: "1", binId: "A-01" }),
      makeItem({ itemId: "2", binId: undefined as unknown as string }),
    ];
    expect(() => calculatePickZoneCoverage(items)).toThrow(
      "Bin ID required for zone determination",
    );
  });
});

describe("validateMultiZonePickList", () => {
  it("throws when the items list is null", () => {
    expect(() => validateMultiZonePickList(null as unknown as PickListItem[])).toThrow(
      "Items required",
    );
  });

  it("propagates the missing binId error from zone coverage", () => {
    expect(() => validateMultiZonePickList([makeItem({ binId: "" })])).toThrow(
      "Bin ID required for zone determination",
    );
  });

  it("returns true for an empty list", () => {
    expect(validateMultiZonePickList([])).toBe(true);
  });

  it("returns true for a single zone", () => {
    const items = [makeItem({ itemId: "1", binId: "A-01" }), makeItem({ itemId: "2", binId: "A-02" })];
    expect(validateMultiZonePickList(items)).toBe(true);
  });

  it("returns true when the list spans exactly three zones", () => {
    const items = [
      makeItem({ itemId: "1", binId: "A-01" }),
      makeItem({ itemId: "2", binId: "B-01" }),
      makeItem({ itemId: "3", binId: "C-01" }),
    ];
    expect(validateMultiZonePickList(items)).toBe(true);
  });

  it("returns false when the list spans more than three zones", () => {
    const items = [
      makeItem({ itemId: "1", binId: "A-01" }),
      makeItem({ itemId: "2", binId: "B-01" }),
      makeItem({ itemId: "3", binId: "C-01" }),
      makeItem({ itemId: "4", binId: "D-01" }),
    ];
    expect(validateMultiZonePickList(items)).toBe(false);
  });

  it("counts distinct zones, not items, when checking the limit", () => {
    const items = [
      makeItem({ itemId: "1", binId: "A-01" }),
      makeItem({ itemId: "2", binId: "A-02" }),
      makeItem({ itemId: "3", binId: "B-01" }),
      makeItem({ itemId: "4", binId: "B-02" }),
      makeItem({ itemId: "5", binId: "C-01" }),
      makeItem({ itemId: "6", binId: "C-02" }),
    ];
    expect(validateMultiZonePickList(items)).toBe(true);
  });
});

describe("sortPickListByZone", () => {
  it("throws when the items list is null", () => {
    expect(() => sortPickListByZone(null as unknown as PickListItem[])).toThrow(
      "Items required",
    );
  });

  it("throws when the items list is undefined", () => {
    expect(() => sortPickListByZone(undefined as unknown as PickListItem[])).toThrow(
      "Items required",
    );
  });

  it("returns an empty array for an empty input", () => {
    expect(sortPickListByZone([])).toEqual([]);
  });

  it("returns a single item unchanged", () => {
    const item = makeItem({ itemId: "ONLY" });
    expect(sortPickListByZone([item])).toEqual([item]);
  });

  it("orders items by zone first and sequence second", () => {
    const items = [
      makeItem({ itemId: "B2", binId: "B-01", sequence: 2 }),
      makeItem({ itemId: "A1", binId: "A-09", sequence: 1 }),
      makeItem({ itemId: "B1", binId: "B-05", sequence: 1 }),
      makeItem({ itemId: "A2", binId: "A-02", sequence: 2 }),
    ];
    const result = sortPickListByZone(items);
    expect(result.map((i) => i.itemId)).toEqual(["A1", "A2", "B1", "B2"]);
  });

  it("groups bins regardless of the case of their zone prefix", () => {
    const items = [
      makeItem({ itemId: "b-lower", binId: "b-01", sequence: 1 }),
      makeItem({ itemId: "a-upper", binId: "A-01", sequence: 1 }),
      makeItem({ itemId: "B-upper", binId: "B-02", sequence: 2 }),
    ];
    const result = sortPickListByZone(items);
    expect(result.map((i) => i.itemId)).toEqual(["a-upper", "b-lower", "B-upper"]);
  });

  it("does not mutate the input array", () => {
    const items = [
      makeItem({ itemId: "2", binId: "B-01", sequence: 1 }),
      makeItem({ itemId: "1", binId: "A-01", sequence: 1 }),
    ];
    const snapshot = items.map((i) => i.itemId);
    const result = sortPickListByZone(items);
    expect(result).not.toBe(items);
    expect(items.map((i) => i.itemId)).toEqual(snapshot);
    expect(result.map((i) => i.itemId)).toEqual(["1", "2"]);
  });

  it("keeps every item, including duplicates by zone and sequence", () => {
    const items = [
      makeItem({ itemId: "X", binId: "A-01", sequence: 3 }),
      makeItem({ itemId: "Y", binId: "A-02", sequence: 3 }),
      makeItem({ itemId: "Z", binId: "A-03", sequence: 1 }),
    ];
    const result = sortPickListByZone(items);
    expect(result).toHaveLength(3);
    expect(result.map((i) => i.itemId)).toEqual(["Z", "X", "Y"]);
  });
});
