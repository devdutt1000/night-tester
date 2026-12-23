import { describe, it, expect } from 'vitest';
import { 
  evaluateEmergencyKillswitch, 
  evaluateMaintenanceWindowMode, 
  evaluateDryRunLoggingMode 
} from '../src/fraud-operational-controls.js';
import { TransactionContext } from '../src/fraud-types.js';

const mockContext: TransactionContext = {
  transactionId: 'tx-123',
  userId: 'user-1',
  amount: 100,
  currency: 'USD',
  ipAddress: '127.0.0.1',
  deviceFingerprint: 'abc-123',
  billingCountry: 'US',
  shippingCountry: 'US',
  cardBin: '123456',
  timestamp: '2023-01-01T00:00:00Z',
  merchantId: 'm-1'
};

describe('fraud-operational-controls', () => {
  describe('evaluateEmergencyKillswitch', () => {
    it('should throw error if parameters are invalid', () => {
      // @ts-expect-error testing invalid inputs
      expect(() => evaluateEmergencyKillswitch(null, true)).toThrow('Invalid parameters provided');
      // @ts-expect-error testing invalid inputs
      expect(() => evaluateEmergencyKillswitch(mockContext, 'true')).toThrow('Invalid parameters provided');
    });

    it('should return default result when killswitch is inactive', () => {
      const result = evaluateEmergencyKillswitch(mockContext, false);
      expect(result).toEqual({
        ruleId: 'RULE-OPS-KILLSWITCH',
        ruleName: 'Emergency Killswitch Rule',
        triggered: false,
        score: 0,
        reason: 'System operating normally'
      });
    });

    it('should return high score result when killswitch is active', () => {
      const result = evaluateEmergencyKillswitch(mockContext, true);
      expect(result).toEqual({
        ruleId: 'RULE-OPS-KILLSWITCH',
        ruleName: 'Emergency Killswitch Rule',
        triggered: true,
        score: 100,
        reason: 'Global emergency fraud killswitch activated (manual override block all)'
      });
    });
  });

  describe('evaluateMaintenanceWindowMode', () => {
    it('should throw error if parameters are invalid', () => {
      // @ts-expect-error testing invalid inputs
      expect(() => evaluateMaintenanceWindowMode(null, true)).toThrow('Invalid parameters provided');
      // @ts-expect-error testing invalid inputs
      expect(() => evaluateMaintenanceWindowMode(mockContext, 'true')).toThrow('Invalid parameters provided');
    });

    it('should return default result when maintenance mode is inactive', () => {
      const result = evaluateMaintenanceWindowMode(mockContext, false);
      expect(result).toEqual({
        ruleId: 'RULE-OPS-MAINTENANCE',
        ruleName: 'Maintenance Window Mode Rule',
        triggered: false,
        score: 0,
        reason: 'Live traffic mode'
      });
    });

    it('should return result indicating maintenance mode active', () => {
      const result = evaluateMaintenanceWindowMode(mockContext, true);
      expect(result).toEqual({
        ruleId: 'RULE-OPS-MAINTENANCE',
        ruleName: 'Maintenance Window Mode Rule',
        triggered: true,
        score: 0,
        reason: 'System in scheduled maintenance mode (bypass strict blocks)'
      });
    });
  });

  describe('evaluateDryRunLoggingMode', () => {
    it('should throw error if parameters are invalid', () => {
      // @ts-expect-error testing invalid inputs
      expect(() => evaluateDryRunLoggingMode(null, true)).toThrow('Invalid parameters provided');
      // @ts-expect-error testing invalid inputs
      expect(() => evaluateDryRunLoggingMode(mockContext, 'true')).toThrow('Invalid parameters provided');
    });

    it('should return default result when dry run is inactive', () => {
      const result = evaluateDryRunLoggingMode(mockContext, false);
      expect(result).toEqual({
        ruleId: 'RULE-OPS-DRYRUN',
        ruleName: 'Dry Run Mode Rule',
        triggered: false,
        score: 0,
        reason: 'Active enforcement mode'
      });
    });

    it('should return result indicating dry run active', () => {
      const result = evaluateDryRunLoggingMode(mockContext, true);
      expect(result).toEqual({
        ruleId: 'RULE-OPS-DRYRUN',
        ruleName: 'Dry Run Mode Rule',
        triggered: true,
        score: 0,
        reason: 'Dry-run shadow scoring mode active (actions logged but not enforced)'
      });
    });
  });
});
