import { Address } from './types.js';

export function validateAddress(address: Address): { valid: boolean; errors: ReadonlyArray<string> } {
  const errors: string[] = [];

  if (!address) {
    return { valid: false, errors: ['Address object is null or undefined'] };
  }

  if (!address.street || address.street.trim() === '') {
    errors.push('Street is required');
  }
  if (!address.city || address.city.trim() === '') {
    errors.push('City is required');
  }
  if (!address.state || address.state.trim() === '') {
    errors.push('State is required');
  }
  if (!address.zipCode || address.zipCode.trim() === '') {
    errors.push('Zip code is required');
  } else if (!/^[A-Z0-9\s-]{3,10}$/i.test(address.zipCode)) {
    errors.push('Invalid zip code format');
  }
  if (!address.country || address.country.trim() === '') {
    errors.push('Country is required');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

export function formatAddressString(address: Address): string {
  const validation = validateAddress(address);
  if (!validation.valid) {
    throw new Error(`Cannot format invalid address: ${validation.errors.join(', ')}`);
  }
  return `${address.street}, ${address.city}, ${address.state} ${address.zipCode}, ${address.country}`;
}

export function isDomesticAddress(address: Address, homeCountry: string): boolean {
  if (!address || !homeCountry) {
    throw new Error('Address and home country required');
  }
  return address.country.trim().toUpperCase() === homeCountry.trim().toUpperCase();
}
