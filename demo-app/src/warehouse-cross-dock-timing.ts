import { WarehouseItem } from './warehouse-types.js';

export function validateCrossDockTiming(item: WarehouseItem, arrivalHour: number, departureHour: number): boolean {
  if (!item) {
    throw new Error('Item required');
  }
  if (arrivalHour < 0 || arrivalHour > 23 || departureHour < 0 || departureHour > 23) {
    throw new Error('Hours must be between 0 and 23');
  }
  if (arrivalHour >= departureHour) {
    return false;
  }
  // Cross dock turnaround must be within 12 hours
  return (departureHour - arrivalHour) <= 12;
}

export function calculateCrossDockTurnaroundTime(arrivalHour: number, departureHour: number): number {
  if (arrivalHour < 0 || departureHour < 0) {
    throw new Error('Hours cannot be negative');
  }
  let diff = departureHour - arrivalHour;
  if (diff < 0) {
    diff += 24; // overnight cross dock
  }
  return diff;
}

export function validateCrossDockBatchLimit(items: WarehouseItem[]): boolean {
  if (!items) {
    throw new Error('Items required');
  }
  const totalUnits = items.reduce((sum, i) => sum + i.quantity, 0);
  return totalUnits <= 500; // Max cross dock batch unit limit
}
