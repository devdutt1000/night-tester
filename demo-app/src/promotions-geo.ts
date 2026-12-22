import { PromotionResult } from './promotions-types.js';

export function evaluateGeographicRestriction(countryCode: string, allowedCountries: string[], result: PromotionResult): PromotionResult {
  if (!countryCode || !allowedCountries || !result) {
    throw new Error('Invalid geographic restriction parameters');
  }

  const normalized = countryCode.trim().toUpperCase();
  const isAllowed = allowedCountries.map(c => c.trim().toUpperCase()).includes(normalized);

  if (!isAllowed) {
    return {
      promotionId: 'geo-restricted',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'Promotion not available in your region'
    };
  }

  return result;
}

export function validateCountryCode(code: string): boolean {
  if (!code) {
    return false;
  }
  return /^[A-Z]{2}$/.test(code.trim().toUpperCase());
}

export function filterAllowedCountries(countries: string[]): string[] {
  if (!countries) {
    throw new Error('Countries array required');
  }
  return countries.map(c => c.trim().toUpperCase()).filter(c => c.length === 2);
}
