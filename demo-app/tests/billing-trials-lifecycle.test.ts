import { describe, it, expect } from 'vitest';
import {
  calculateTrialDuration,
  isTrialExpired,
  convertTrialToActive
} from '../src/billing-trials-lifecycle.js';

describe('billing-trials-lifecycle', () => {
  describe('calculateTrialDuration', () => {
    it('should calculate correct duration in seconds for valid days', () => {
      expect(calculateTrialDuration(0)).toBe(0);
      expect(calculateTrialDuration(1)).toBe(86400);
      expect(calculateTrialDuration(14)).toBe(14 * 86400);
      expect(calculateTrialDuration(365)).toBe(365 * 86400);
    });

    it('should throw an error for negative days', () => {
      expect(() => calculateTrialDuration(-1)).toThrow('Trial days must be between 0 and 365');
      expect(() => calculateTrialDuration(-100)).toThrow('Trial days must be between 0 and 365');
    });

    it('should throw an error for days greater than 365', () => {
      expect(() => calculateTrialDuration(366)).toThrow('Trial days must be between 0 and 365');
      expect(() => calculateTrialDuration(500)).toThrow('Trial days must be between 0 and 365');
    });
  });

  describe('isTrialExpired', () => {
    const startTimestamp = 1700000000; // e.g. 2023-11-14

    it('should return false when current timestamp is before trial end', () => {
      // 7 days trial = 7 * 86400 seconds = 604800 seconds
      const trialDays = 7;
      const currentTimestamp = startTimestamp + 1000; // shortly after start
      expect(isTrialExpired(startTimestamp, trialDays, currentTimestamp)).toBe(false);
    });

    it('should return false when current timestamp is exactly at trial end', () => {
      const trialDays = 7;
      const trialDuration = 7 * 86400;
      const currentTimestamp = startTimestamp + trialDuration;
      // condition: currentTimestamp > trialEnd -> false when equal
      expect(isTrialExpired(startTimestamp, trialDays, currentTimestamp)).toBe(false);
    });

    it('should return true when current timestamp is after trial end', () => {
      const trialDays = 7;
      const trialDuration = 7 * 86400;
      const currentTimestamp = startTimestamp + trialDuration + 1;
      expect(isTrialExpired(startTimestamp, trialDays, currentTimestamp)).toBe(true);
    });

    it('should throw an error if trialStartTimestamp is 0 or negative', () => {
      expect(() => isTrialExpired(0, 7, 1700001000)).toThrow('Invalid trial expiration parameters');
      expect(() => isTrialExpired(-100, 7, 1700001000)).toThrow('Invalid trial expiration parameters');
    });

    it('should throw an error if trialDays is negative', () => {
      expect(() => isTrialExpired(1700000000, -1, 1700001000)).toThrow('Invalid trial expiration parameters');
    });

    it('should throw an error if currentTimestamp is 0 or negative', () => {
      expect(() => isTrialExpired(1700000000, 7, 0)).toThrow('Invalid trial expiration parameters');
      expect(() => isTrialExpired(1700000000, 7, -50)).toThrow('Invalid trial expiration parameters');
    });
  });

  describe('convertTrialToActive', () => {
    it('should return active when status is trialing', () => {
      expect(convertTrialToActive('trialing')).toBe('active');
    });

    it('should throw an error when status is not trialing', () => {
      expect(() => convertTrialToActive('active')).toThrow('Only trialing subscriptions can be converted');
      expect(() => convertTrialToActive('canceled')).toThrow('Only trialing subscriptions can be converted');
      expect(() => convertTrialToActive('')).toThrow('Only trialing subscriptions can be converted');
    });
  });
});
