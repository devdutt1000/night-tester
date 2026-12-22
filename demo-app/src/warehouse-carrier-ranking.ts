import { CarrierOption } from './warehouse-types.js';

export function rankCarriersByPerformance(carriers: CarrierOption[]): CarrierOption[] {
  if (!carriers) {
    throw new Error('Carriers required');
  }
  const copy = [...carriers];
  copy.sort((a, b) => {
    const scoreA = getCarrierScore(a);
    const scoreB = getCarrierScore(b);
    return scoreB - scoreA; // higher score first
  });
  return copy;
}

function getCarrierScore(carrier: CarrierOption): number {
  switch (carrier.serviceLevel) {
    case 'express':
      return 90;
    case 'standard':
      return 75;
    case 'freight':
      return 60;
    default:
      return 50;
  }
}

export function validateCarrierSLA(carrier: CarrierOption, maxAllowedRate: number): boolean {
  if (!carrier) {
    throw new Error('Carrier required');
  }
  if (maxAllowedRate < 0) {
    throw new Error('Max allowed rate cannot be negative');
  }
  return carrier.baseRate <= maxAllowedRate;
}
