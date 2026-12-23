import { describe, it, expect } from 'vitest';
import {
  evaluateTwoFactorUsage,
  evaluateRecentCredentialChange,
  evaluateKnownDeviceCheck,
} from '../src/fraud-security-flags.js';
import { TransactionContext } from '../src/fraud-types.js';

const mockContext: TransactionContext = {
  transactionId: 'tx-123',
  userId: 'user-1',
  amount: 100,
  currency: 'USD',
  ipAddress: '127.0.0.1',
  deviceFingerprint: 'device-1',
  billingCountry: 'US',
  shippingCountry: 'US',
  cardBin: '123456',
  timestamp: '2023-01-01T00:00:00Z',
  merchantId: 'm-1',
};

describe('fraud-security-flags', () => {
  describe('evaluateTwoFactorUsage', () => {
    it('should return triggered false when 2FA is enabled', () => {
      const result = evaluateTwoFactorUsage(mockContext, true);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.ruleId).toBe('RULE-SEC-2FA');
    });

    it('should return triggered true when 2FA is disabled', () => {
      const result = evaluateTwoFactorUsage(mockContext, false);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(25);
    });

    it('should throw an error for invalid parameters', () => {
      expect(() => evaluateTwoFactorUsage(null as any, true)).toThrow('Invalid parameters provided');
      expect(() => evaluateTwoFactorUsage(mockContext, null as any)).toThrow('Invalid parameters provided');
    });
  });

  describe('evaluateRecentCredentialChange', () => {
    it('should not trigger if changes were more than 24 hours ago', () => {
      const result = evaluateRecentCredentialChange(mockContext, 25);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.ruleId).toBe('RULE-SEC-CRED-CHANGE');
    });

    it('should trigger if changes were less than 24 hours ago', () => {
      const result = evaluateRecentCredentialChange(mockContext, 23);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(45);
    });

    it('should trigger if changes were exactly 0 hours ago', () => {
      const result = evaluateRecentCredentialChange(mockContext, 0);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(45);
    });

    it('should throw an error for invalid parameters', () => {
      expect(() => evaluateRecentCredentialChange(null as any, 10)).toThrow('Invalid parameters provided');
      expect(() => evaluateRecentCredentialChange(mockContext, -1)).toThrow('Invalid parameters provided');
    });
  });

  describe('evaluateKnownDeviceCheck', () => {
    it('should return triggered false for a recognized device', () => {
      const result = evaluateKnownDeviceCheck(mockContext, true);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.ruleId).toBe('RULE-SEC-DEVICE');
    });

    it('should return triggered true for an unrecognized device', () => {
      const result = evaluateKnownDeviceCheck(mockContext, false);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(30);
    });

    it('should throw an error for invalid parameters', () => {
      expect(() => evaluateKnownDeviceCheck(null as any, true)).toThrow('Invalid parameters provided');
      expect(() => evaluateKnownDeviceCheck(mockContext, null as any)).toThrow('Invalid parameters provided');
    });
  });
});
