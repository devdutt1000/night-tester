import { CarrierOption, WarehouseItem } from './warehouse-types.js';

export function selectBestCarrier(items: WarehouseItem[], carriers: CarrierOption[], isExpress: boolean): CarrierOption {
  if (!items || items.length === 0) {
    throw new Error('Items required');
  }
  if (!carriers || carriers.length === 0) {
    throw new Error('Carriers list required');
  }

  const totalWeight = items.reduce((sum, i) => sum + i.weightKg * i.quantity, 0);
  const targetService = isExpress ? 'express' : 'standard';

  const eligible = carriers.filter(c => c.maxWeightKg >= totalWeight && c.serviceLevel === targetService);
  if (eligible.length === 0) {
    // Fallback to any carrier supporting weight
    const fallback = carriers.filter(c => c.maxWeightKg >= totalWeight);
    if (fallback.length === 0) {
      throw new Error('No carrier found supporting total weight');
    }
    fallback.sort((a, b) => a.baseRate - b.baseRate);
    return fallback[0];
  }

  eligible.sort((a, b) => a.baseRate - b.baseRate);
  return eligible[0];
}

export function calculateCarrierRate(carrier: CarrierOption, weightKg: number): number {
  if (!carrier) {
    throw new Error('Carrier required');
  }
  if (weightKg < 0) {
    throw new Error('Weight cannot be negative');
  }
  const rate = carrier.baseRate + weightKg * 1.5;
  return Math.round(rate * 100) / 100;
}

export function validateCarrierWeightLimit(carrier: CarrierOption, totalWeight: number): boolean {
  if (!carrier) {
    throw new Error('Carrier required');
  }
  if (totalWeight < 0) {
    throw new Error('Weight cannot be negative');
  }
  return totalWeight <= carrier.maxWeightKg;
}
