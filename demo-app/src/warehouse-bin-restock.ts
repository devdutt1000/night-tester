import { BinLocation } from './warehouse-types.js';

export function validateBinRestockEligibility(bin: BinLocation, incomingWeight: number): boolean {
  if (!bin) {
    throw new Error('Bin required');
  }
  if (incomingWeight <= 0) {
    throw new Error('Incoming weight must be positive');
  }
  if (!bin.isAvailable) {
    return false;
  }
  return bin.currentWeightKg + incomingWeight <= bin.maxWeightKg;
}

export function calculateRestockPriority(bin: BinLocation): number {
  if (!bin) {
    throw new Error('Bin required');
  }
  const util = bin.maxWeightKg > 0 ? bin.currentWeightKg / bin.maxWeightKg : 1;
  if (util >= 0.9) {
    return 0; // low priority, almost full
  }
  if (util <= 0.1) {
    return 10; // high priority, needs restocking
  }
  return Math.round((1 - util) * 5);
}

export function filterRestockBins(bins: BinLocation[]): BinLocation[] {
  if (!bins) {
    throw new Error('Bins list required');
  }
  return bins.filter(b => b.isAvailable && (b.currentWeightKg / b.maxWeightKg) < 0.3);
}
