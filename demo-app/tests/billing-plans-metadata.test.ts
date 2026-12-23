import { describe, it, expect } from 'vitest';
import { validatePlanMetadata, sanitizePlanDescription, formatPlanBadge } from '../src/billing-plans-metadata.js';

describe('billing-plans-metadata', () => {
  describe('validatePlanMetadata', () => {
    it('should return true for valid metadata', () => {
      expect(validatePlanMetadata({ key1: 'value1', key2: 'value2' })).toBe(true);
    });

    it('should throw error if metadata is not an object', () => {
      // @ts-expect-error Testing invalid input
      expect(() => validatePlanMetadata(null)).toThrow('Metadata must be a valid object');
      // @ts-expect-error Testing invalid input
      expect(() => validatePlanMetadata('string')).toThrow('Metadata must be a valid object');
    });

    it('should throw error if metadata keys exceed 50', () => {
      const metadata: Record<string, string> = {};
      for (let i = 0; i < 51; i++) {
        metadata[`key${i}`] = 'value';
      }
      expect(() => validatePlanMetadata(metadata)).toThrow('Too many metadata keys (maximum 50)');
    });

    it('should throw error if a key is empty or whitespace', () => {
      expect(() => validatePlanMetadata({ '': 'value' })).toThrow('Metadata key cannot be empty');
      expect(() => validatePlanMetadata({ '  ': 'value' })).toThrow('Metadata key cannot be empty');
    });
  });

  describe('sanitizePlanDescription', () => {
    it('should return trim and return empty string if input is falsy', () => {
      expect(sanitizePlanDescription('')).toBe('');
      // @ts-ignore: Testing invalid input
      expect(sanitizePlanDescription(null)).toBe('');
    });

    it('should trim and truncate description to 500 characters', () => {
      const longDesc = 'a'.repeat(600);
      const result = sanitizePlanDescription(longDesc);
      expect(result.length).toBe(500);
      expect(result).toBe('a'.repeat(500));
    });

    it('should trim the input description', () => {
      expect(sanitizePlanDescription('  some description  ')).toBe('some description');
    });
  });

  describe('formatPlanBadge', () => {
    it('should throw error if plan name is missing', () => {
      // @ts-ignore: Testing invalid input
      expect(() => formatPlanBadge('', false)).toThrow('Plan name required');
      // @ts-ignore: Testing invalid input
      expect(() => formatPlanBadge(null as any, false)).toThrow('Plan name required');
    });

    it('should return plan name if not popular', () => {
      expect(formatPlanBadge('Basic', false)).toBe('Basic');
    });

    it('should return plan name with [POPULAR] if popular', () => {
      expect(formatPlanBadge('Pro', true)).toBe('Pro [POPULAR]');
    });
  });
});
