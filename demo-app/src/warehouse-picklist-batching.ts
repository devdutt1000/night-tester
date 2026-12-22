import { PickListItem } from './warehouse-types.js';

export function estimatePickDurationMinutes(items: PickListItem[]): number {
  if (!items) {
    throw new Error('Items list required');
  }
  let totalMinutes = 0;
  let uniqueBins = new Set<string>();

  for (const item of items) {
    if (item.quantity <= 0) {
      throw new Error('Quantity must be positive');
    }
    totalMinutes += item.quantity * 0.5; // 30 seconds per item
    uniqueBins.add(item.binId);
  }

  totalMinutes += uniqueBins.size * 1.5; // 1.5 minutes travel per bin
  return Math.round(totalMinutes * 10) / 10;
}

export function splitPickListBatch(items: PickListItem[], maxItemsPerBatch: number): PickListItem[][] {
  if (!items) {
    throw new Error('Items required');
  }
  if (maxItemsPerBatch <= 0) {
    throw new Error('Max items per batch must be positive');
  }

  const batches: PickListItem[][] = [];
  let currentBatch: PickListItem[] = [];

  for (const item of items) {
    currentBatch.push(item);
    if (currentBatch.length >= maxItemsPerBatch) {
      batches.push(currentBatch);
      currentBatch = [];
    }
  }

  if (currentBatch.length > 0) {
    batches.push(currentBatch);
  }

  return batches;
}

export function validatePickBatchCapacity(items: PickListItem[], maxTotalUnits: number): boolean {
  if (!items) {
    throw new Error('Items required');
  }
  if (maxTotalUnits < 0) {
    throw new Error('Max total units cannot be negative');
  }
  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
  return totalUnits <= maxTotalUnits;
}
