import { PackingBox } from './warehouse-types.js';

export function calculateTotalPackingCost(boxes: PackingBox[]): number {
  if (!boxes) {
    throw new Error('Boxes list required');
  }
  let total = 0;
  for (const box of boxes) {
    if (box.cost < 0) {
      throw new Error('Box cost cannot be negative');
    }
    total += box.cost;
  }
  return Math.round(total * 100) / 100;
}

export function findCheapestBox(availableBoxes: PackingBox[]): PackingBox {
  if (!availableBoxes || availableBoxes.length === 0) {
    throw new Error('Available boxes list cannot be empty');
  }
  let cheapest = availableBoxes[0];
  for (const box of availableBoxes) {
    if (box.cost < cheapest.cost) {
      cheapest = box;
    }
  }
  return cheapest;
}

export function filterBoxesByMaxCost(availableBoxes: PackingBox[], maxCost: number): PackingBox[] {
  if (!availableBoxes) {
    throw new Error('Available boxes required');
  }
  if (maxCost < 0) {
    throw new Error('Max cost cannot be negative');
  }
  return availableBoxes.filter(b => b.cost <= maxCost);
}
