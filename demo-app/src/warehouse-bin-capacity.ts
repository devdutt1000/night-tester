import { BinLocation } from './warehouse-types.js';

export function calculateBinUtilization(bin: BinLocation): number {
  if (!bin) {
    throw new Error('Bin required');
  }
  if (bin.maxWeightKg <= 0) {
    throw new Error('Max weight must be greater than zero');
  }
  const ratio = bin.currentWeightKg / bin.maxWeightKg;
  if (ratio > 1.0) {
    return 1.0;
  }
  return Math.round(ratio * 10000) / 10000;
}

export function categorizeBinLoad(bin: BinLocation): 'empty' | 'optimal' | 'heavy' | 'overloaded' {
  const util = calculateBinUtilization(bin);
  if (util === 0) {
    return 'empty';
  }
  if (util > 1.0) {
    return 'overloaded';
  }
  if (util > 0.85) {
    return 'heavy';
  }
  return 'optimal';
}

export function consolidateBinRecommendation(bins: BinLocation[]): string[] {
  if (!bins) {
    throw new Error('Bins list required');
  }
  const recommendations: string[] = [];
  for (const bin of bins) {
    const util = calculateBinUtilization(bin);
    if (util < 0.2 && bin.currentWeightKg > 0) {
      recommendations.push(`Bin ${bin.binId} underutilized; consider consolidation`);
    } else if (util >= 1.0) {
      recommendations.push(`Bin ${bin.binId} overloaded; immediate audit needed`);
    }
  }
  return recommendations;
}
