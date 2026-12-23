import { describe, it, expect } from 'vitest';
import { calculateProrationHours, computeHourlyRate, validateHourWindow } from '../src/billing-proration-hours.js';

describe('billing-proration-hours', () => {
  describe('calculateProrationHours', () => {
    it('should calculate remaining hours correctly', () => {
      expect(calculateProrationHours(100, 30)).toBe(70);
    });

    it('should throw error for non-positive total hours', () => {
      expect(() => calculateProrationHours(0, 10)).toThrow('Invalid hour counts');
      expect(() => calculateProrationHours(-10, 10)).toThrow('Invalid hour counts');
    });

    it('should throw error for negative consumed hours', () => {
      expect(() => calculateProrationHours(100, -5)).toThrow('Invalid hour counts');
    });

    it('should throw error if consumed hours exceed total hours', () => {
      expect(() => calculateProrationHours(100, 101)).toThrow('Invalid hour counts');
    });
  });

  describe('computeHourlyRate', () => {
    it('should calculate hourly rate correctly', () => {
      expect(computeHourlyRate(1000, 100)).toBe(10);
    });

    it('should round to nearest integer', () => {
      expect(computeHourlyRate(1000, 3)).toBe(333);
    });

    it('should throw error for non-positive total hours', () => {
      expect(() => computeHourlyRate(1000, 0)).toThrow('Total hours must be positive');
      expect(() => computeHourlyRate(1000, -10)).toThrow('Total hours must be positive');
    });
  });

  describe('validateHourWindow', () => {
    it('should return true for valid window', () => {
      expect(validateHourWindow(1, 5)).toBe(true);
    });

    it('should throw error for out of bounds hours', () => {
      expect(() => validateHourWindow(-1, 5)).toThrow('Hours must be between 0 and 23');
      expect(() => validateHourWindow(1, 24)).toThrow('Hours must be between 0 and 23');
    });

    it('should throw error if start hour is not before end hour', () => {
      expect(() => validateHourWindow(5, 5)).toThrow('Start hour must be before end hour');
      expect(() => validateHourWindow(10, 5)).toThrow('Start hour must be before end hour');
    });
  });
});
