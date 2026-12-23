import { describe, it, expect } from "vitest";
import {
  groupSlotsByDate,
  sortSlotsByTime,
  validateSlotTimeRange,
} from "../src/warehouse-slot-scheduling.js";
import type { DeliverySlot } from "../src/warehouse-types.js";

function makeSlot(overrides: Partial<DeliverySlot> = {}): DeliverySlot {
  return {
    slotId: "slot-1",
    dateStr: "2026-12-24",
    startTime: "09:00",
    endTime: "11:00",
    maxCapacity: 10,
    bookedCount: 0,
    ...overrides,
  };
}

describe("groupSlotsByDate", () => {
  it("throws when the slot list is missing", () => {
    expect(() => groupSlotsByDate(null as unknown as DeliverySlot[])).toThrow(
      "Slots list required",
    );
  });

  it("throws when a slot has no date string", () => {
    expect(() => groupSlotsByDate([makeSlot({ dateStr: "" })])).toThrow(
      "Slot date string required",
    );
  });

  it("returns an empty object for an empty list", () => {
    expect(groupSlotsByDate([])).toEqual({});
  });

  it("groups slots under their date string", () => {
    const a = makeSlot({ slotId: "a", dateStr: "2026-12-24" });
    const b = makeSlot({ slotId: "b", dateStr: "2026-12-25" });
    const c = makeSlot({ slotId: "c", dateStr: "2026-12-24" });
    const grouped = groupSlotsByDate([a, b, c]);
    expect(Object.keys(grouped).sort()).toEqual(["2026-12-24", "2026-12-25"]);
    expect(grouped["2026-12-24"]).toEqual([a, c]);
    expect(grouped["2026-12-25"]).toEqual([b]);
  });

  it("keeps the original slot objects and input order within each group", () => {
    const first = makeSlot({ slotId: "first", startTime: "13:00", endTime: "14:00" });
    const second = makeSlot({ slotId: "second", startTime: "09:00", endTime: "10:00" });
    const grouped = groupSlotsByDate([first, second]);
    expect(grouped["2026-12-24"][0]).toBe(first);
    expect(grouped["2026-12-24"][1]).toBe(second);
  });
});

describe("sortSlotsByTime", () => {
  it("throws when the slot list is missing", () => {
    expect(() => sortSlotsByTime(undefined as unknown as DeliverySlot[])).toThrow(
      "Slots list required",
    );
  });

  it("returns an empty array for an empty list", () => {
    expect(sortSlotsByTime([])).toEqual([]);
  });

  it("orders slots by date first", () => {
    const later = makeSlot({ slotId: "later", dateStr: "2026-12-26", startTime: "08:00" });
    const earlier = makeSlot({ slotId: "earlier", dateStr: "2026-12-24", startTime: "15:00" });
    const sorted = sortSlotsByTime([later, earlier]);
    expect(sorted.map((s) => s.slotId)).toEqual(["earlier", "later"]);
  });

  it("orders slots by start time within the same date", () => {
    const late = makeSlot({ slotId: "late", startTime: "14:00", endTime: "15:00" });
    const early = makeSlot({ slotId: "early", startTime: "08:00", endTime: "09:00" });
    const mid = makeSlot({ slotId: "mid", startTime: "11:00", endTime: "12:00" });
    const sorted = sortSlotsByTime([late, early, mid]);
    expect(sorted.map((s) => s.slotId)).toEqual(["early", "mid", "late"]);
  });

  it("does not mutate the input array", () => {
    const input = [
      makeSlot({ slotId: "b", startTime: "12:00" }),
      makeSlot({ slotId: "a", startTime: "08:00" }),
    ];
    const snapshot = [...input];
    const sorted = sortSlotsByTime(input);
    expect(sorted).not.toBe(input);
    expect(input).toEqual(snapshot);
    expect(sorted.map((s) => s.slotId)).toEqual(["a", "b"]);
  });

  it("returns a single-element list unchanged", () => {
    const only = makeSlot({ slotId: "only" });
    const sorted = sortSlotsByTime([only]);
    expect(sorted).toEqual([only]);
    expect(sorted[0]).toBe(only);
  });
});

describe("validateSlotTimeRange", () => {
  it("throws when the slot is missing", () => {
    expect(() => validateSlotTimeRange(null as unknown as DeliverySlot)).toThrow(
      "Slot and time boundaries required",
    );
  });

  it("throws when the start time is empty", () => {
    expect(() => validateSlotTimeRange(makeSlot({ startTime: "" }))).toThrow(
      "Slot and time boundaries required",
    );
  });

  it("throws when the end time is empty", () => {
    expect(() => validateSlotTimeRange(makeSlot({ endTime: "" }))).toThrow(
      "Slot and time boundaries required",
    );
  });

  it("returns true when the start time is before the end time", () => {
    expect(validateSlotTimeRange(makeSlot({ startTime: "09:00", endTime: "11:00" }))).toBe(true);
  });

  it("returns false when start and end are equal", () => {
    expect(validateSlotTimeRange(makeSlot({ startTime: "10:00", endTime: "10:00" }))).toBe(false);
  });

  it("returns false when the start time is after the end time", () => {
    expect(validateSlotTimeRange(makeSlot({ startTime: "12:00", endTime: "10:00" }))).toBe(false);
  });
});
