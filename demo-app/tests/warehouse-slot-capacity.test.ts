import { describe, it, expect } from "vitest";
import {
  calculateSlotOverbookingRisk,
  validateSlotBufferTime,
  findPeakCapacitySlots,
} from "../src/warehouse-slot-capacity.js";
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

describe("calculateSlotOverbookingRisk", () => {
  it("throws when the slot is missing", () => {
    expect(() => calculateSlotOverbookingRisk(null as unknown as DeliverySlot)).toThrow(
      "Slot required",
    );
  });

  it("returns 'low' when the slot is empty", () => {
    expect(calculateSlotOverbookingRisk(makeSlot({ bookedCount: 0 }))).toBe("low");
  });

  it("returns 'low' just below the 0.7 utilisation threshold", () => {
    expect(calculateSlotOverbookingRisk(makeSlot({ maxCapacity: 10, bookedCount: 6 }))).toBe("low");
  });

  it("returns 'medium' at exactly 0.7 utilisation", () => {
    expect(calculateSlotOverbookingRisk(makeSlot({ maxCapacity: 10, bookedCount: 7 }))).toBe("medium");
  });

  it("returns 'medium' just below the 0.9 utilisation threshold", () => {
    expect(calculateSlotOverbookingRisk(makeSlot({ maxCapacity: 10, bookedCount: 8 }))).toBe("medium");
  });

  it("returns 'high' at exactly 0.9 utilisation", () => {
    expect(calculateSlotOverbookingRisk(makeSlot({ maxCapacity: 10, bookedCount: 9 }))).toBe("high");
  });

  it("returns 'high' when fully booked", () => {
    expect(calculateSlotOverbookingRisk(makeSlot({ maxCapacity: 10, bookedCount: 10 }))).toBe("high");
  });

  it("returns 'high' when overbooked", () => {
    expect(calculateSlotOverbookingRisk(makeSlot({ maxCapacity: 10, bookedCount: 12 }))).toBe("high");
  });

  it("returns 'high' when max capacity is zero", () => {
    expect(calculateSlotOverbookingRisk(makeSlot({ maxCapacity: 0, bookedCount: 0 }))).toBe("high");
  });

  it("returns 'high' when max capacity is negative", () => {
    expect(calculateSlotOverbookingRisk(makeSlot({ maxCapacity: -5, bookedCount: 0 }))).toBe("high");
  });
});

describe("validateSlotBufferTime", () => {
  it("throws when the first slot is missing", () => {
    expect(() =>
      validateSlotBufferTime(null as unknown as DeliverySlot, makeSlot(), 0),
    ).toThrow("Both slots required");
  });

  it("throws when the second slot is missing", () => {
    expect(() =>
      validateSlotBufferTime(makeSlot(), undefined as unknown as DeliverySlot, 0),
    ).toThrow("Both slots required");
  });

  it("throws when the minimum buffer is negative", () => {
    expect(() => validateSlotBufferTime(makeSlot(), makeSlot({ slotId: "slot-2" }), -1)).toThrow(
      "Buffer time cannot be negative",
    );
  });

  it("returns true for slots on different days", () => {
    const a = makeSlot({ dateStr: "2026-12-24", startTime: "09:00", endTime: "11:00" });
    const b = makeSlot({ dateStr: "2026-12-25", startTime: "09:00", endTime: "11:00" });
    expect(validateSlotBufferTime(a, b, 30)).toBe(true);
  });

  it("returns true when the first slot ends before the second starts", () => {
    const a = makeSlot({ startTime: "08:00", endTime: "09:00" });
    const b = makeSlot({ startTime: "10:00", endTime: "11:00" });
    expect(validateSlotBufferTime(a, b, 0)).toBe(true);
  });

  it("returns true when the second slot ends before the first starts", () => {
    const a = makeSlot({ startTime: "10:00", endTime: "11:00" });
    const b = makeSlot({ startTime: "08:00", endTime: "09:00" });
    expect(validateSlotBufferTime(a, b, 0)).toBe(true);
  });

  it("returns true when the slots are back to back (end equals start)", () => {
    const a = makeSlot({ startTime: "09:00", endTime: "10:00" });
    const b = makeSlot({ startTime: "10:00", endTime: "11:00" });
    expect(validateSlotBufferTime(a, b, 0)).toBe(true);
    expect(validateSlotBufferTime(b, a, 0)).toBe(true);
  });

  it("returns false when the same-day slots overlap", () => {
    const a = makeSlot({ startTime: "09:00", endTime: "11:00" });
    const b = makeSlot({ startTime: "10:00", endTime: "12:00" });
    expect(validateSlotBufferTime(a, b, 0)).toBe(false);
  });

  it("returns false when one same-day slot fully contains the other", () => {
    const a = makeSlot({ startTime: "08:00", endTime: "14:00" });
    const b = makeSlot({ startTime: "10:00", endTime: "11:00" });
    expect(validateSlotBufferTime(a, b, 0)).toBe(false);
  });

  it("accepts a zero minimum buffer", () => {
    const a = makeSlot({ startTime: "09:00", endTime: "10:00" });
    const b = makeSlot({ startTime: "10:00", endTime: "11:00" });
    expect(() => validateSlotBufferTime(a, b, 0)).not.toThrow();
  });
});

describe("findPeakCapacitySlots", () => {
  it("throws when the slots list is missing", () => {
    expect(() => findPeakCapacitySlots(null as unknown as DeliverySlot[])).toThrow(
      "Slots list required",
    );
  });

  it("returns an empty array for an empty list", () => {
    expect(findPeakCapacitySlots([])).toEqual([]);
  });

  it("excludes slots below 0.85 utilisation", () => {
    const slot = makeSlot({ maxCapacity: 20, bookedCount: 16 }); // 0.80
    expect(findPeakCapacitySlots([slot])).toEqual([]);
  });

  it("includes a slot at exactly 0.85 utilisation", () => {
    const slot = makeSlot({ maxCapacity: 20, bookedCount: 17 }); // 0.85
    expect(findPeakCapacitySlots([slot])).toEqual([slot]);
  });

  it("includes overbooked and fully booked slots", () => {
    const full = makeSlot({ slotId: "full", maxCapacity: 10, bookedCount: 10 });
    const over = makeSlot({ slotId: "over", maxCapacity: 10, bookedCount: 13 });
    expect(findPeakCapacitySlots([full, over])).toEqual([full, over]);
  });

  it("excludes an empty slot with zero capacity (0/0 is not a peak)", () => {
    const slot = makeSlot({ maxCapacity: 0, bookedCount: 0 });
    expect(findPeakCapacitySlots([slot])).toEqual([]);
  });

  it("includes a zero-capacity slot that has bookings (division yields Infinity)", () => {
    const slot = makeSlot({ slotId: "zero-cap", maxCapacity: 0, bookedCount: 3 });
    expect(findPeakCapacitySlots([slot])).toEqual([slot]);
  });

  it("keeps input order and filters a mixed list", () => {
    const low = makeSlot({ slotId: "low", maxCapacity: 10, bookedCount: 2 });
    const peakA = makeSlot({ slotId: "peak-a", maxCapacity: 10, bookedCount: 9 });
    const mid = makeSlot({ slotId: "mid", maxCapacity: 10, bookedCount: 7 });
    const peakB = makeSlot({ slotId: "peak-b", maxCapacity: 10, bookedCount: 10 });
    expect(findPeakCapacitySlots([peakA, low, mid, peakB])).toEqual([peakA, peakB]);
  });

  it("does not modify the input array", () => {
    const slots = [makeSlot({ bookedCount: 9 }), makeSlot({ slotId: "b", bookedCount: 1 })];
    const copy = [...slots];
    findPeakCapacitySlots(slots);
    expect(slots).toEqual(copy);
  });
});
