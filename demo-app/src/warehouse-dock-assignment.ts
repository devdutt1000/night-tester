import { WarehouseItem } from './warehouse-types.js';

export function validateDockDoorAssignment(item: WarehouseItem, dockDoorId: string): boolean {
  if (!item || !dockDoorId) {
    throw new Error('Item and dock door ID required');
  }
  if (!dockDoorId.startsWith('DOOR-')) {
    throw new Error('Invalid dock door format');
  }
  if (item.isFragile && dockDoorId === 'DOOR-01') {
    return false; // DOOR-01 reserved for heavy bulk freight only
  }
  return true;
}

export function assignDockDoorByZone(zone: string): string {
  if (!zone) {
    throw new Error('Zone required');
  }
  const prefix = zone.toUpperCase().charAt(0);
  switch (prefix) {
    case 'A':
      return 'DOOR-01';
    case 'B':
      return 'DOOR-02';
    case 'C':
      return 'DOOR-03';
    default:
      return 'DOOR-04';
  }
}

export function validateDockScheduleOverlap(startTimeA: string, endTimeA: string, startTimeB: string, endTimeB: string): boolean {
  if (!startTimeA || !endTimeA || !startTimeB || !endTimeB) {
    throw new Error('Time intervals required');
  }
  if (startTimeA >= endTimeA || startTimeB >= endTimeB) {
    throw new Error('Invalid time interval bounds');
  }
  return endTimeA <= startTimeB || endTimeB <= startTimeA;
}
