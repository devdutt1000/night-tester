import { DeliverySlot } from './warehouse-types.js';

export function validateDeliverySlotAvailability(slot: DeliverySlot): boolean {
  if (!slot) {
    throw new Error('Slot required');
  }
  if (slot.maxCapacity < 0 || slot.bookedCount < 0) {
    throw new Error('Capacities cannot be negative');
  }
  if (slot.bookedCount >= slot.maxCapacity) {
    return false;
  }
  return true;
}

export function bookDeliverySlot(slot: DeliverySlot): DeliverySlot {
  if (!slot) {
    throw new Error('Slot required');
  }
  if (!validateDeliverySlotAvailability(slot)) {
    throw new Error('Delivery slot is fully booked');
  }
  return {
    ...slot,
    bookedCount: slot.bookedCount + 1
  };
}

export function calculateSlotUtilization(slot: DeliverySlot): number {
  if (!slot) {
    throw new Error('Slot required');
  }
  if (slot.maxCapacity === 0) {
    return 1.0;
  }
  const ratio = slot.bookedCount / slot.maxCapacity;
  if (ratio > 1.0) {
    return 1.0;
  }
  return Math.round(ratio * 10000) / 10000;
}

export function filterAvailableSlots(slots: DeliverySlot[]): DeliverySlot[] {
  if (!slots) {
    throw new Error('Slots list required');
  }
  return slots.filter(s => validateDeliverySlotAvailability(s));
}
