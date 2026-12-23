import { describe, it, expect } from "vitest";
import {
  validateDeliverySlotAvailability,
  bookDeliverySlot,
  calculateSlotUtilization,
  filterAvailableSlots,
} from "../src/warehouse-delivery-slot.js";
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

describe("validateDeliverySlotAvailability", () => {
  it("throws when the slot is missing", () => {
    expect(() => validateDeliverySlotAvailability(null as unknown as DeliverySlot)).toThrow(
      "Slot required",
    );
  });

  it("throws when max capacity is negative", () => {
    expect(() => validateDeliverySlotAvailability(makeSlot({ maxCapacity: -1 }))).toThrow(
      "Capacities cannot be negative",
    );
  });

  it("throws when booked count is negative", () => {
    expect(() => validateDeliverySlotAvailability(makeSlot({ bookedCount: -1 }))).toThrow(
      "Capacities cannot be negative",
    );
  });

  it("returns true when the slot has free capacity", () => {
    expect(validateDeliverySlotAvailability(makeSlot({ bookedCount: 3 }))).toBe(true);
  });

  it("returns true when one place is still free", () => {
    expect(validateDeliverySlotAvailability(makeSlot({ bookedCount: 9 }))).toBe(true);
  });

  it("returns false when the slot is exactly full", () => {
    expect(validateDeliverySlotAvailability(makeSlot({ bookedCount: 10 }))).toBe(false);
  });

  it("returns false when booked count exceeds max capacity", () => {
    expect(validateDeliverySlotAvailability(makeSlot({ bookedCount: 12 }))).toBe(false);
  });

  it("returns false when max capacity is zero", () => {
    expect(validateDeliverySlotAvailability(makeSlot({ maxCapacity: 0, bookedCount: 0 }))).toBe(
      false,
    );
  });
});

describe("bookDeliverySlot", () => {
  it("throws when the slot is missing", () => {
    expect(() => bookDeliverySlot(null as unknown as DeliverySlot)).toThrow("Slot required");
  });

  it("throws when the slot is fully booked", () => {
    expect(() => bookDeliverySlot(makeSlot({ maxCapacity: 2, bookedCount: 2 }))).toThrow(
      "Delivery slot is fully booked",
    );
  });

  it("propagates the negative capacity error from validation", () => {
    expect(() => bookDeliverySlot(makeSlot({ bookedCount: -1 }))).toThrow(
      "Capacities cannot be negative",
    );
  });

  it("increments the booked count by one", () => {
    const booked = bookDeliverySlot(makeSlot({ bookedCount: 4 }));
    expect(booked.bookedCount).toBe(5);
  });

  it("returns a new object and leaves the input unchanged", () => {
    const slot = makeSlot({ bookedCount: 1 });
    const booked = bookDeliverySlot(slot);
    expect(booked).not.toBe(slot);
    expect(slot.bookedCount).toBe(1);
  });

  it("keeps every other field of the slot", () => {
    const slot = makeSlot({ slotId: "slot-42", bookedCount: 0, maxCapacity: 5 });
    expect(bookDeliverySlot(slot)).toEqual({ ...slot, bookedCount: 1 });
  });

  it("books the last free place, leaving the slot full", () => {
    const booked = bookDeliverySlot(makeSlot({ maxCapacity: 3, bookedCount: 2 }));
    expect(booked.bookedCount).toBe(3);
    expect(validateDeliverySlotAvailability(booked)).toBe(false);
  });
});

describe("calculateSlotUtilization", () => {
  it("throws when the slot is missing", () => {
    expect(() => calculateSlotUtilization(null as unknown as DeliverySlot)).toThrow(
      "Slot required",
    );
  });

  it("returns 1 when max capacity is zero", () => {
    expect(calculateSlotUtilization(makeSlot({ maxCapacity: 0, bookedCount: 0 }))).toBe(1);
  });

  it("returns 0 for an empty slot", () => {
    expect(calculateSlotUtilization(makeSlot({ bookedCount: 0 }))).toBe(0);
  });

  it("returns the ratio for a partially booked slot", () => {
    expect(calculateSlotUtilization(makeSlot({ maxCapacity: 10, bookedCount: 5 }))).toBe(0.5);
  });

  it("rounds the ratio to four decimal places", () => {
    expect(calculateSlotUtilization(makeSlot({ maxCapacity: 3, bookedCount: 1 }))).toBe(0.3333);
    expect(calculateSlotUtilization(makeSlot({ maxCapacity: 3, bookedCount: 2 }))).toBe(0.6667);
  });

  it("returns exactly 1 for a full slot", () => {
    expect(calculateSlotUtilization(makeSlot({ maxCapacity: 10, bookedCount: 10 }))).toBe(1);
  });

  it("caps utilization at 1 when booked count exceeds capacity", () => {
    expect(calculateSlotUtilization(makeSlot({ maxCapacity: 10, bookedCount: 15 }))).toBe(1);
  });
});

describe("filterAvailableSlots", () => {
  it("throws when the slots list is missing", () => {
    expect(() => filterAvailableSlots(null as unknown as DeliverySlot[])).toThrow(
      "Slots list required",
    );
  });

  it("returns an empty array for an empty list", () => {
    expect(filterAvailableSlots([])).toEqual([]);
  });

  it("keeps only slots with free capacity, preserving order", () => {
    const open1 = makeSlot({ slotId: "a", bookedCount: 0 });
    const full = makeSlot({ slotId: "b", maxCapacity: 2, bookedCount: 2 });
    const open2 = makeSlot({ slotId: "c", bookedCount: 9 });
    expect(filterAvailableSlots([open1, full, open2])).toEqual([open1, open2]);
  });

  it("returns an empty array when every slot is full", () => {
    const slots = [
      makeSlot({ slotId: "a", maxCapacity: 1, bookedCount: 1 }),
      makeSlot({ slotId: "b", maxCapacity: 0, bookedCount: 0 }),
    ];
    expect(filterAvailableSlots(slots)).toEqual([]);
  });

  it("does not mutate the input list", () => {
    const slots = [
      makeSlot({ slotId: "a", bookedCount: 0 }),
      makeSlot({ slotId: "b", maxCapacity: 1, bookedCount: 1 }),
    ];
    const snapshot = [...slots];
    filterAvailableSlots(slots);
    expect(slots).toEqual(snapshot);
    expect(slots).toHaveLength(2);
  });

  it("propagates the negative capacity error from a slot in the list", () => {
    expect(() => filterAvailableSlots([makeSlot({ maxCapacity: -2 })])).toThrow(
      "Capacities cannot be negative",
    );
  });

  it("propagates the missing slot error for a null entry", () => {
    expect(() => filterAvailableSlots([null as unknown as DeliverySlot])).toThrow("Slot required");
  });
});
