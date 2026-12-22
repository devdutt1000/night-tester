import { CarrierOption } from './warehouse-types.js';

export function calculateCarrierSurcharge(carrier: CarrierOption, isRemoteArea: boolean, isHazmat: boolean): number {
  if (!carrier) {
    throw new Error('Carrier required');
  }
  let surcharge = 0;
  if (isRemoteArea) {
    surcharge += 12.50;
  }
  if (isHazmat) {
    if (carrier.serviceLevel === 'freight') {
      surcharge += 25.00;
    } else {
      throw new Error('Standard or express carriers do not support hazmat items');
    }
  }
  return Math.round(surcharge * 100) / 100;
}

export function validateCarrierSurchargeEligibility(carrier: CarrierOption, isHazmat: boolean): boolean {
  if (!carrier) {
    throw new Error('Carrier required');
  }
  if (isHazmat && carrier.serviceLevel !== 'freight') {
    return false;
  }
  return true;
}

export function getCarrierInsuranceCap(carrier: CarrierOption): number {
  if (!carrier) {
    throw new Error('Carrier required');
  }
  switch (carrier.serviceLevel) {
    case 'express':
      return 5000;
    case 'standard':
      return 1000;
    case 'freight':
      return 50000;
    default:
      return 500;
  }
}
