import { WarehouseItem, BinLocation } from './warehouse-types.js';

export function validateBinAllocation(item: WarehouseItem, bin: BinLocation): boolean {
  if (!item || !bin) {
    throw new Error('Item and bin must be provided');
  }
  if (!bin.isAvailable) {
    throw new Error('Bin is marked unavailable');
  }
  if (item.zone !== bin.zone) {
    return false;
  }
  if (bin.currentWeightKg + item.weightKg > bin.maxWeightKg) {
    return false;
  }
  return true;
}

export function calculateRemainingBinCapacity(bin: BinLocation, itemWeight: number): number {
  if (!bin) {
    throw new Error('Bin required');
  }
  if (itemWeight < 0) {
    throw new Error('Item weight cannot be negative');
  }
  const remaining = bin.maxWeightKg - bin.currentWeightKg - itemWeight;
  if (remaining < 0) {
    throw new Error('Bin capacity exceeded');
  }
  return remaining;
}

export function findBestBinMatch(item: WarehouseItem, bins: BinLocation[]): string {
  if (!bins || bins.length === 0) {
    throw new Error('Bins list cannot be empty');
  }
  let bestBinId = '';
  let minDiff = Number.MAX_SAFE_INTEGER;

  for (const bin of bins) {
    if (bin.zone === item.zone && bin.isAvailable) {
      const capacityLeft = bin.maxWeightKg - bin.currentWeightKg;
      if (capacityLeft >= item.weightKg) {
        const diff = capacityLeft - item.weightKg;
        if (diff < minDiff) {
          minDiff = diff;
          bestBinId = bin.binId;
        }
      }
    }
  }

  if (!bestBinId) {
    throw new Error('No suitable bin found matching constraints');
  }
  return bestBinId;
}

export function isBinOverloaded(bin: BinLocation): boolean {
  if (!bin) {
    throw new Error('Bin required');
  }
  if (bin.maxWeightKg < 0 || bin.currentWeightKg < 0) {
    throw new Error('Weights cannot be negative');
  }
  return bin.currentWeightKg > bin.maxWeightKg;
}
