import { describe, it, expect } from 'vitest';
import { evaluateWeekendTransaction, evaluateNightHourTransaction, evaluateHolidaySeasonRisk } from '../src/fraud-time-rules.js';
import { TransactionContext } from '../src/fraud-types.js';

describe('fraud-time-rules', () => {
  const mockContext = {} as TransactionContext;

  describe('evaluateWeekendTransaction', () => {
    it('should return score 10 and triggered true for weekend', () => {
      const result = evaluateWeekendTransaction(mockContext, true);
      expect(result).toEqual({
        ruleId: 'RULE-TIME-WEEKEND',
        ruleName: 'Weekend Timing Risk Rule',
        triggered: true,
        score: 10,
        reason: 'Transaction occurred during weekend hours'
      });
    });

    it('should return score 0 and triggered false for weekday', () => {
      const result = evaluateWeekendTransaction(mockContext, false);
      expect(result).toEqual({
        ruleId: 'RULE-TIME-WEEKEND',
        ruleName: 'Weekend Timing Risk Rule',
        triggered: false,
        score: 0,
        reason: 'Transaction occurred on a weekday'
      });
    });

    it('should throw error for invalid arguments', () => {
      expect(() => evaluateWeekendTransaction(null as any, true)).toThrow('Invalid context or isWeekend provided');
      expect(() => evaluateWeekendTransaction(mockContext, 'true' as any)).toThrow('Invalid context or isWeekend provided');
    });
  });

  describe('evaluateNightHourTransaction', () => {
    it('should return score 25 for night hours (1-5)', () => {
      const hours = [1, 3, 5];
      hours.forEach(hour => {
        const result = evaluateNightHourTransaction(mockContext, hour);
        expect(result.triggered).toBe(true);
        expect(result.score).toBe(25);
        expect(result.reason).toContain(`Transaction occurred during high-risk night hours (${hour}:00)`);
      });
    });

    it('should return score 0 for daytime/evening hours', () => {
      const hours = [0, 6, 23];
      hours.forEach(hour => {
        const result = evaluateNightHourTransaction(mockContext, hour);
        expect(result.triggered).toBe(false);
        expect(result.score).toBe(0);
        expect(result.reason).toBe('Transaction during normal daytime/evening hours');
      });
    });

    it('should throw error for invalid hourOfDay', () => {
      expect(() => evaluateNightHourTransaction(mockContext, -1)).toThrow('Invalid context or hourOfDay (must be 0-23)');
      expect(() => evaluateNightHourTransaction(mockContext, 24)).toThrow('Invalid context or hourOfDay (must be 0-23)');
      expect(() => evaluateNightHourTransaction(null as any, 1)).toThrow('Invalid context or hourOfDay (must be 0-23)');
    });
  });

  describe('evaluateHolidaySeasonRisk', () => {
    it('should return score 5 for holiday season', () => {
      const result = evaluateHolidaySeasonRisk(mockContext, true);
      expect(result).toEqual({
        ruleId: 'RULE-TIME-HOLIDAY',
        ruleName: 'Holiday Season Factor Rule',
        triggered: true,
        score: 5,
        reason: 'Holiday shopping season traffic adjustment'
      });
    });

    it('should return score 0 for non-holiday season', () => {
      const result = evaluateHolidaySeasonRisk(mockContext, false);
      expect(result).toEqual({
        ruleId: 'RULE-TIME-HOLIDAY',
        ruleName: 'Holiday Season Factor Rule',
        triggered: false,
        score: 0,
        reason: 'Standard season'
      });
    });

    it('should throw error for invalid context', () => {
      expect(() => evaluateHolidaySeasonRisk(null as any, true)).toThrow('Invalid context provided');
    });
  });
});
