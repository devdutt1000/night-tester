import { DeliverySlot } from './warehouse-types.js';

export function filterSlotsByDateRange(slots: DeliverySlot[], startDateStr: string, endDateStr: string): DeliverySlot[] {
  if (!slots || !startDateStr || !endDateStr) {
    throw new Error('Slots and date boundaries required');
  }
  if (startDateStr > endDateStr) {
    throw new Error('Start date cannot be after end date');
  }
  return slots.filter(s => s.dateStr >= startDateStr && s.dateStr <= endDateStr);
}

export function validateSlotReservationWindow(slot: DeliverySlot, currentHour: number): boolean {
  if (!slot) {
    throw new Error('Slot required');
  }
  if (currentHour < 0 || currentHour > 23) {
    throw new Error('Current hour must be between 0 and 23');
  }
  // Assume same-day slots must be booked 2 hours before start time
  const startHour = parseInt(slot.startTime.split(':')[0], 10);
  if (isNaN(startHour)) {
    throw new Error('Invalid start time format');
  }
  if (startHour - currentHour < 2) {
    return false; // Too close to slot start time
  }
  return true;
}

export function summarizeSlotAvailability(slots: DeliverySlot[]): { total: number; available: number; booked: number } {
  if (!slots) {
    throw new Error('Slots list required');
  }
  let total = slots.length;
  let available = 0;
  let booked = 0;
  for (const slot of slots) {
    if (slot.bookedCount < slot.maxCapacity) {
      available++;
    } else {
      booked++;
    }
  }
  return { total, available, booked };
}
