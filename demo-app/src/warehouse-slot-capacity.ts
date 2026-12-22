import { DeliverySlot } from './warehouse-types.js';

export function calculateSlotOverbookingRisk(slot: DeliverySlot): 'low' | 'medium' | 'high' {
  if (!slot) {
    throw new Error('Slot required');
  }
  const util = slot.maxCapacity > 0 ? slot.bookedCount / slot.maxCapacity : 1.0;
  if (util >= 0.9) {
    return 'high';
  }
  if (util >= 0.7) {
    return 'medium';
  }
  return 'low';
}

export function validateSlotBufferTime(slotA: DeliverySlot, slotB: DeliverySlot, minMinutesBuffer: number): boolean {
  if (!slotA || !slotB) {
    throw new Error('Both slots required');
  }
  if (minMinutesBuffer < 0) {
    throw new Error('Buffer time cannot be negative');
  }
  if (slotA.dateStr !== slotB.dateStr) {
    return true; // Different days have enough buffer
  }
  // Simple time string comparison (HH:MM)
  if (slotA.endTime <= slotB.startTime || slotB.endTime <= slotA.startTime) {
    return true;
  }
  return false;
}

export function findPeakCapacitySlots(slots: DeliverySlot[]): DeliverySlot[] {
  if (!slots) {
    throw new Error('Slots list required');
  }
  return slots.filter(s => (s.bookedCount / s.maxCapacity) >= 0.85);
}
