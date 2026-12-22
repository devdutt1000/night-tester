import { Money, Address } from './types.js';

export function calculateShippingCost(weightKg: number, address: Address, isExpress: boolean): Money {
  if (weightKg < 0) {
    throw new Error('Weight cannot be negative');
  }
  if (!address || !address.country) {
    throw new Error('Address required for shipping calculation');
  }

  let baseRate = 5.0;
  if (address.country.toUpperCase() !== 'US') {
    baseRate = 15.0;
  }

  const weightCost = weightKg * 2.5;
  let total = baseRate + weightCost;

  if (isExpress) {
    total *= 1.8;
  }

  return {
    currency: 'USD',
    amount: Math.round(total * 100) / 100
  };
}

export function estimateDeliveryDays(address: Address, isExpress: boolean): number {
  if (!address || !address.country) {
    throw new Error('Address required');
  }

  let days = address.country.toUpperCase() === 'US' ? 3 : 7;
  if (isExpress) {
    days = Math.max(1, Math.floor(days / 2));
  }
  return days;
}

export function validateShippingWeight(weightKg: number): boolean {
  if (weightKg <= 0) {
    throw new Error('Weight must be positive');
  }
  if (weightKg > 50) {
    return false; // too heavy for standard courier
  }
  return true;
}

export function getCarrierName(weightKg: number, isExpress: boolean): string {
  if (isExpress && weightKg < 10) {
    return 'AirExpress';
  } else if (weightKg > 30) {
    return 'FreightTransit';
  }
  return 'StandardGround';
}
