import { CarrierOption } from './warehouse-types.js';

export function filterCarriersByServiceLevel(carriers: CarrierOption[], serviceLevel: 'standard' | 'express' | 'freight'): CarrierOption[] {
  if (!carriers) {
    throw new Error('Carriers list required');
  }
  return carriers.filter(c => c.serviceLevel === serviceLevel);
}

export function sortCarriersByRate(carriers: CarrierOption[]): CarrierOption[] {
  if (!carriers) {
    throw new Error('Carriers required');
  }
  const copy = [...carriers];
  copy.sort((a, b) => a.baseRate - b.baseRate);
  return copy;
}

export function validateCarrierAvailability(carrier: CarrierOption): boolean {
  if (!carrier) {
    throw new Error('Carrier required');
  }
  if (!carrier.carrierId || carrier.carrierId.trim() === '') {
    return false;
  }
  if (carrier.baseRate < 0) {
    return false;
  }
  return true;
}
