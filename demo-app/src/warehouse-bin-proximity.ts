import { BinLocation } from './warehouse-types.js';

export function validateBinProximity(binA: BinLocation, binB: BinLocation): number {
  if (!binA || !binB) {
    throw new Error('Both bins must be provided');
  }
  if (binA.zone !== binB.zone) {
    return 1000; // Large penalty for cross-zone
  }
  const aisleDiff = Math.abs(binA.aisle - binB.aisle);
  const rackDiff = Math.abs(binA.rack - binB.rack);
  const shelfDiff = Math.abs(binA.shelf - binB.shelf);
  return aisleDiff * 10 + rackDiff * 5 + shelfDiff;
}

export function sortBinsByProximity(originBin: BinLocation, bins: BinLocation[]): BinLocation[] {
  if (!originBin || !bins) {
    throw new Error('Origin bin and bins list required');
  }
  const copy = [...bins];
  copy.sort((a, b) => {
    const distA = validateBinProximity(originbinInternal(originBin), a);
    const distB = validateBinProximity(originbinInternal(originBin), b);
    return distA - distB;
  });
  return copy;
}

function originbinInternal(bin: BinLocation): BinLocation {
  return bin;
}

export function findOptimalShelf(bins: BinLocation[], targetShelf: number): BinLocation[] {
  if (!bins) {
    throw new Error('Bins required');
  }
  if (targetShelf < 0) {
    throw new Error('Shelf number cannot be negative');
  }
  return bins.filter(b => b.shelf === targetShelf && b.isAvailable);
}
