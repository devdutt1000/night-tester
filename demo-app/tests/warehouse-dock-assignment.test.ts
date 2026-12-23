import { describe, it, expect } from "vitest";
import {
  validateDockDoorAssignment,
  assignDockDoorByZone,
  validateDockScheduleOverlap,
} from "../src/warehouse-dock-assignment.js";
import type { WarehouseItem } from "../src/warehouse-types.js";

function makeItem(overrides: Partial<WarehouseItem> = {}): WarehouseItem {
  return {
    sku: "sku-1",
    quantity: 1,
    weightKg: 10,
    volumeCubicMeters: 0.1,
    isFragile: false,
    zone: "A",
    ...overrides,
  };
}

describe("validateDockDoorAssignment", () => {
  it("throws when the item is null", () => {
    expect(() => validateDockDoorAssignment(null as unknown as WarehouseItem, "DOOR-02")).toThrow(
      "Item and dock door ID required",
    );
  });

  it("throws when the item is undefined", () => {
    expect(() => validateDockDoorAssignment(undefined as unknown as WarehouseItem, "DOOR-02")).toThrow(
      "Item and dock door ID required",
    );
  });

  it("throws when the dock door ID is empty", () => {
    expect(() => validateDockDoorAssignment(makeItem(), "")).toThrow("Item and dock door ID required");
  });

  it("reports the missing-input error before the format error", () => {
    expect(() => validateDockDoorAssignment(null as unknown as WarehouseItem, "bad")).toThrow(
      "Item and dock door ID required",
    );
  });

  it("throws for a door ID without the DOOR- prefix", () => {
    expect(() => validateDockDoorAssignment(makeItem(), "GATE-01")).toThrow("Invalid dock door format");
  });

  it("throws for a door ID with a lowercase prefix", () => {
    expect(() => validateDockDoorAssignment(makeItem(), "door-01")).toThrow("Invalid dock door format");
  });

  it("throws for a door ID missing the hyphen", () => {
    expect(() => validateDockDoorAssignment(makeItem(), "DOOR01")).toThrow("Invalid dock door format");
  });

  it("returns true for a non-fragile item on DOOR-01", () => {
    expect(validateDockDoorAssignment(makeItem({ isFragile: false }), "DOOR-01")).toBe(true);
  });

  it("returns false for a fragile item on DOOR-01", () => {
    expect(validateDockDoorAssignment(makeItem({ isFragile: true }), "DOOR-01")).toBe(false);
  });

  it("returns true for a fragile item on a door other than DOOR-01", () => {
    expect(validateDockDoorAssignment(makeItem({ isFragile: true }), "DOOR-02")).toBe(true);
  });

  it("returns true for a non-fragile item on a door other than DOOR-01", () => {
    expect(validateDockDoorAssignment(makeItem({ isFragile: false }), "DOOR-04")).toBe(true);
  });

  it("accepts a bare DOOR- prefix with no suffix", () => {
    expect(validateDockDoorAssignment(makeItem(), "DOOR-")).toBe(true);
  });
});

describe("assignDockDoorByZone", () => {
  it("throws when the zone is empty", () => {
    expect(() => assignDockDoorByZone("")).toThrow("Zone required");
  });

  it("maps zone starting with A to DOOR-01", () => {
    expect(assignDockDoorByZone("A")).toBe("DOOR-01");
  });

  it("maps zone starting with B to DOOR-02", () => {
    expect(assignDockDoorByZone("B")).toBe("DOOR-02");
  });

  it("maps zone starting with C to DOOR-03", () => {
    expect(assignDockDoorByZone("C")).toBe("DOOR-03");
  });

  it("maps zone starting with any other letter to DOOR-04", () => {
    expect(assignDockDoorByZone("D")).toBe("DOOR-04");
    expect(assignDockDoorByZone("Z")).toBe("DOOR-04");
  });

  it("matches the zone prefix case-insensitively", () => {
    expect(assignDockDoorByZone("a")).toBe("DOOR-01");
    expect(assignDockDoorByZone("b")).toBe("DOOR-02");
    expect(assignDockDoorByZone("c")).toBe("DOOR-03");
  });

  it("uses only the first character of a multi-character zone", () => {
    expect(assignDockDoorByZone("A12")).toBe("DOOR-01");
    expect(assignDockDoorByZone("cold-storage")).toBe("DOOR-03");
  });

  it("maps a zone whose first character is not a letter to DOOR-04", () => {
    expect(assignDockDoorByZone("1A")).toBe("DOOR-04");
    expect(assignDockDoorByZone(" A")).toBe("DOOR-04");
  });
});

describe("validateDockScheduleOverlap", () => {
  it("throws when any time value is empty", () => {
    expect(() => validateDockScheduleOverlap("", "10:00", "09:00", "11:00")).toThrow(
      "Time intervals required",
    );
    expect(() => validateDockScheduleOverlap("08:00", "", "09:00", "11:00")).toThrow(
      "Time intervals required",
    );
    expect(() => validateDockScheduleOverlap("08:00", "10:00", "", "11:00")).toThrow(
      "Time intervals required",
    );
    expect(() => validateDockScheduleOverlap("08:00", "10:00", "09:00", "")).toThrow(
      "Time intervals required",
    );
  });

  it("throws when interval A starts at its end time", () => {
    expect(() => validateDockScheduleOverlap("10:00", "10:00", "09:00", "11:00")).toThrow(
      "Invalid time interval bounds",
    );
  });

  it("throws when interval A ends before it starts", () => {
    expect(() => validateDockScheduleOverlap("11:00", "08:00", "09:00", "10:00")).toThrow(
      "Invalid time interval bounds",
    );
  });

  it("throws when interval B starts at its end time", () => {
    expect(() => validateDockScheduleOverlap("08:00", "10:00", "11:00", "11:00")).toThrow(
      "Invalid time interval bounds",
    );
  });

  it("throws when interval B ends before it starts", () => {
    expect(() => validateDockScheduleOverlap("08:00", "10:00", "11:00", "09:00")).toThrow(
      "Invalid time interval bounds",
    );
  });

  it("returns true when interval A is entirely before interval B", () => {
    expect(validateDockScheduleOverlap("08:00", "09:00", "10:00", "11:00")).toBe(true);
  });

  it("returns true when interval B is entirely before interval A", () => {
    expect(validateDockScheduleOverlap("10:00", "11:00", "08:00", "09:00")).toBe(true);
  });

  it("returns true when the intervals only touch at a boundary", () => {
    expect(validateDockScheduleOverlap("08:00", "10:00", "10:00", "11:00")).toBe(true);
    expect(validateDockScheduleOverlap("10:00", "11:00", "08:00", "10:00")).toBe(true);
  });

  it("returns false when the intervals partially overlap", () => {
    expect(validateDockScheduleOverlap("08:00", "10:30", "10:00", "11:00")).toBe(false);
    expect(validateDockScheduleOverlap("10:00", "11:00", "08:00", "10:30")).toBe(false);
  });

  it("returns false when one interval contains the other", () => {
    expect(validateDockScheduleOverlap("08:00", "12:00", "09:00", "10:00")).toBe(false);
    expect(validateDockScheduleOverlap("09:00", "10:00", "08:00", "12:00")).toBe(false);
  });

  it("returns false when the intervals are identical", () => {
    expect(validateDockScheduleOverlap("08:00", "10:00", "08:00", "10:00")).toBe(false);
  });
});
