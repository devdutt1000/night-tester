import { describe, it, expect } from 'vitest';
import {
  formatDunningNotification,
  validateCardUpdateData,
  getDunningEscalationLevel,
} from '../src/billing-dunning-notify.js';

describe('billing-dunning-notify', () => {
  describe('formatDunningNotification', () => {
    it('should format message correctly for valid inputs', () => {
      expect(formatDunningNotification(1, 5)).toBe(
        'Payment attempt #1 failed. Your subscription will be suspended in 5 days if payment is not updated.'
      );
    });

    it('should throw error for invalid attempt number', () => {
      expect(() => formatDunningNotification(0, 5)).toThrow(
        'Invalid dunning notification parameters'
      );
    });

    it('should throw error for invalid days until suspension', () => {
      expect(() => formatDunningNotification(1, -1)).toThrow(
        'Invalid dunning notification parameters'
      );
    });
  });

  describe('validateCardUpdateData', () => {
    it('should return true for valid card data', () => {
      expect(validateCardUpdateData('1234', 1, 2024)).toBe(true);
      expect(validateCardUpdateData('9999', 12, 2100)).toBe(true);
    });

    it('should throw error for invalid last4', () => {
      expect(() => validateCardUpdateData('123', 1, 2024)).toThrow(
        'Last 4 digits must be exactly 4 characters'
      );
      expect(() => validateCardUpdateData('12345', 1, 2024)).toThrow(
        'Last 4 digits must be exactly 4 characters'
      );
    });

    it('should throw error for invalid month', () => {
      expect(() => validateCardUpdateData('1234', 0, 2024)).toThrow(
        'Expiration month must be between 1 and 12'
      );
      expect(() => validateCardUpdateData('1234', 13, 2024)).toThrow(
        'Expiration month must be between 1 and 12'
      );
    });

    it('should throw error for invalid year', () => {
      expect(() => validateCardUpdateData('1234', 1, 2023)).toThrow(
        'Expiration year out of valid range'
      );
      expect(() => validateCardUpdateData('1234', 1, 2101)).toThrow(
        'Expiration year out of valid range'
      );
    });
  });

  describe('getDunningEscalationLevel', () => {
    it('should return low for 1 attempt', () => {
      expect(getDunningEscalationLevel(1)).toBe('low');
    });

    it('should return medium for 2 attempts', () => {
      expect(getDunningEscalationLevel(2)).toBe('medium');
    });

    it('should return high for 3 attempts', () => {
      expect(getDunningEscalationLevel(3)).toBe('high');
    });

    it('should return critical for >3 attempts', () => {
      expect(getDunningEscalationLevel(4)).toBe('critical');
      expect(getDunningEscalationLevel(100)).toBe('critical');
    });

    it('should throw error for failed attempts less than 1', () => {
      expect(() => getDunningEscalationLevel(0)).toThrow(
        'Failed attempts must be at least 1'
      );
    });
  });
});
