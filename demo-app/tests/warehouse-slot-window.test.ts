import { describe, it, expect } from "vitest";
import {
  filterSlotsByDateRange,
  validateSlotReservationWindow,
  summarizeSlotAvailability,
} from "../src/warehouse-slot-window.js";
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

describe("filterSlotsByDateRange", () => {
  const slots = [
    makeSlot({ slotId: "a", dateStr: "2026-12-22" }),
    makeSlot({ slotId: "b", dateStr: "2026-12-23" }),
    makeSlot({ slotId: "c", dateStr: "2026-12-24" }),
    makeSlot({ slotId: "d", dateStr: "2026-12-25" }),
    makeSlot({ slotId: "e", dateStr: "2026-12-26" }),
  ];

  it("throws when slots is missing", () => {
    expect(() =>
      filterSlotsByDateRange(null as unknown as DeliverySlot[], "2026-12-23", "2026-12-25"),
    ).toThrow("Slots and date boundaries required");
  });

  it("throws when the start date is empty", () => {
    expect(() => filterSlotsByDateRange(slots, "", "2026-12-25")).toThrow(
      "Slots and date boundaries required",
    );
  });

  it("throws when the end date is empty", () => {
    expect(() => filterSlotsByDateRange(slots, "2026-12-23", "")).toThrow(
      "Slots and date boundaries required",
    );
  });

  it("throws when the start date is after the end date", () => {
    expect(() => filterSlotsByDateRange(slots, "2026-12-25", "2026-12-23")).toThrow(
      "Start date cannot be after end date",
    );
  });

  it("includes slots on both boundary dates (inclusive range)", () => {
    const result = filterSlotsByDateRange(slots, "2026-12-23", "2026-12-25");
    expect(result.map((s) => s.slotId)).toEqual(["b", "c", "d"]);
  });

  it("excludes slots outside the range", () => {
    const result = filterSlotsByDateRange(slots, "2026-12-23", "2026-12-24");
    expect(result.map((s) => s.slotId)).toEqual(["b", "c"]);
    expect(result.some((s) => s.dateStr === "2026-12-25")).toBe(false);
  });

  it("returns a single slot when start equals end and matches it", () => {
    const result = filterSlotsByDateRange(slots, "2026-12-24", "2026-12-24");
    expect(result.map((s) => s.slotId)).toEqual(["c"]);
  });

  it("returns an empty array when start equals end and no slot matches", () => {
    expect(filterSlotsByDateRange(slots, "2026-12-30", "2026-12-30")).toEqual([]);
  });

  it("returns an empty array when no slot falls in the range", () => {
    expect(filterSlotsByDateRange(slots, "2027-01-01", "2027-01-05")).toEqual([]);
  });

  it("returns an empty array when the input list is empty", () => {
    expect(filterSlotsByDateRange([], "2026-12-23", "2026-12-25")).toEqual([]);
  });

  it("does not mutate the input array", () => {
    const copy = [...slots];
    filterSlotsByDateRange(slots, "2026-12-23", "2026-12-24");
    expect(slots).toEqual(copy);
  });
});

describe("validateSlotReservationWindow", () => {
  it("throws when the slot is missing", () => {
    expect(() =>
      validateSlotReservationWindow(null as unknown as DeliverySlot, 7),
    ).toThrow("Slot required");
  });

  it("throws when the current hour is negative", () => {
    expect(() => validateSlotReservationWindow(makeSlot(), -1)).toThrow(
      "Current hour must be between 0 and 23",
    );
  });

  it("throws when the current hour is greater than 23", () => {
    expect(() => validateSlotReservationWindow(makeSlot(), 24)).toThrow(
      "Current hour must be between 0 and 23",
    );
  });

  it("accepts the boundary hours 0 and 23", () => {
    expect(() => validateSlotReservationWindow(makeSlot({ startTime: "23:00" }), 0)).not.toThrow();
    expect(() => validateSlotReservationWindow(makeSlot({ startTime: "23:00" }), 23)).not.toThrow();
  });

  it("throws when the start time is not parseable", () => {
    expect(() => validateSlotReservationWindow(makeSlot({ startTime: "abc" }), 7)).toThrow(
      "Invalid start time format",
    );
  });

  it("throws when the start time is empty", () => {
    expect(() => validateSlotReservationWindow(makeSlot({ startTime: "" }), 7)).toThrow(
      "Invalid start time format",
    );
  });

  it("returns false when the slot starts exactly 1 hour from now", () => {
    expect(validateSlotReservationWindow(makeSlot({ startTime: "08:00" }), 7)).toBe(false);
  });

  it("returns false when the slot starts in the same hour", () => {
    expect(validateSlotReservationWindow(makeSlot({ startTime: "07:00" }), 7)).toBe(false);
  });

  it("returns false when the slot start is already past", () => {
    expect(validateSlotReservationWindow(makeSlot({ startTime: "06:00" }), 7)).toBe(false);
  });

  it("returns true when the slot starts exactly 2 hours from now", () => {
    expect(validateSlotReservationWindow(makeSlot({ startTime: "09:00" }), 7)).toBe(true);
  });

  it("returns true when the slot starts well after the 2 hour buffer", () => {
    expect(validateSlotReservationWindow(makeSlot({ startTime: "18:00" }), 7)).toBe(true);
  });

  it("ignores the minutes component of the start time", () => {
    expect(validateSlotReservationWindow(makeSlot({ startTime: "09:59" }), 7)).toBe(true);
    expect(validateSlotReservationWindow(makeSlot({ startTime: "08:59" }), 7)).toBe(false);
  });
});

describe("summarizeSlotAvailability", () => {
  it("throws when the slots list is missing", () => {
    expect(() => summarizeSlotAvailability(null as unknown as DeliverySlot[])).toThrow(
      "Slots list required",
    );
  });

  it("returns zero counts for an empty list", () => {
    expect(summarizeSlotAvailability([])).toEqual({ total: 0, available: 0, booked: 0 });
  });

  it("counts a slot with spare capacity as available", () => {
    expect(
      summarizeSlotAvailability([makeSlot({ maxCapacity: 10, bookedCount: 9 })]),
    ).toEqual({ total: 1, available: 1, booked: 0 });
  });

  it("counts a fully booked slot as booked", () => {
    expect(
      summarizeSlotAvailability([makeSlot({ maxCapacity: 10, bookedCount: 10 })]),
    ).toEqual({ total: 1, available: 0, booked: 1 });
  });

  it("counts an overbooked slot as booked", () => {
    expect(
      summarizeSlotAvailability([makeSlot({ maxCapacity: 10, bookedCount: 12 })]),
    ).toEqual({ total: 1, available: 0, booked: 1 });
  });

  it("counts a zero-capacity slot with no bookings as booked", () => {
    expect(
      summarizeSlotAvailability([makeSlot({ maxCapacity: 0, bookedCount: 0 })]),
    ).toEqual({ total: 1, available: 0, booked: 1 });
  });

  it("splits a mixed list and reports total as the list length", () => {
    const slots = [
      makeSlot({ slotId: "a", maxCapacity: 5, bookedCount: 0 }),
      makeSlot({ slotId: "b", maxCapacity: 5, bookedCount: 5 }),
      makeSlot({ slotId: "c", maxCapacity: 5, bookedCount: 4 }),
      makeSlot({ slotId: "d", maxCapacity: 5, bookedCount: 6 }),
    ];
    expect(summarizeSlotAvailability(slots)).toEqual({ total: 4, available: 2, booked: 2 });
  });
});
