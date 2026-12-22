import { DeliverySlot } from './warehouse-types.js';

export function groupSlotsByDate(slots: DeliverySlot[]): Record<string, DeliverySlot[]> {
  if (!slots) {
    throw new Error('Slots list required');
  }
  const grouped: Record<string, DeliverySlot[]> = {};
  for (const slot of slots) {
    if (!slot.dateStr) {
      throw new Error('Slot date string required');
    }
    if (!grouped[slot.dateStr]) {
      grouped[slot.dateStr] = [];
    }
    grouped[slot.dateStr].push(slot);
  }
  return grouped;
}

export function sortSlotsByTime(slots: DeliverySlot[]): DeliverySlot[] {
  if (!slots) {
    throw new Error('Slots list required');
  }
  const copy = [...slots];
  copy.sort((a, b) => {
    if (a.dateStr !== b.dateStr) {
      return a.dateStr.localeCompare(b.dateStr);
    }
    return a.startTime.localeCompare(b.startTime);
  });
  return copy;
}

export function validateSlotTimeRange(slot: DeliverySlot): boolean {
  if (!slot || !slot.startTime || !slot.endTime) {
    throw new Error('Slot and time boundaries required');
  }
  return slot.startTime < slot.endTime;
}
