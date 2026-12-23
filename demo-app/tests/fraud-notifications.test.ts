import { describe, it, expect } from 'vitest';
import {
  evaluateNotificationDeliveryFailure,
  evaluateAlertBroadcastTrigger,
  evaluateSilentModeCheck,
} from '../src/fraud-notifications.js';
import { TransactionContext } from '../src/fraud-types.js';

const mockContext: TransactionContext = {
  transactionId: 'txn-123',
  userId: 'user-456',
  amount: 100,
  currency: 'USD',
  ipAddress: '127.0.0.1',
  deviceFingerprint: 'device-123',
  billingCountry: 'US',
  shippingCountry: 'US',
  cardBin: '123456',
  timestamp: '2025-01-01T00:00:00Z',
  merchantId: 'merchant-123',
};

describe('fraud-notifications', () => {
  describe('evaluateNotificationDeliveryFailure', () => {
    it('should throw an error if context is null', () => {
      // @ts-expect-error
      expect(() => evaluateNotificationDeliveryFailure(null, 0)).toThrow('Invalid parameters provided');
    });

    it('should throw an error if notificationFailures is negative', () => {
      expect(() => evaluateNotificationDeliveryFailure(mockContext, -1)).toThrow('Invalid parameters provided');
    });

    it('should return not triggered if failures <= 5', () => {
      const result = evaluateNotificationDeliveryFailure(mockContext, 5);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.reason).toBe('Notification delivery normal');
    });

    it('should return triggered if failures > 5', () => {
      const result = evaluateNotificationDeliveryFailure(mockContext, 6);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(15);
      expect(result.reason).toContain('Multiple SMS/Email notification delivery failures: 6');
    });
  });

  describe('evaluateAlertBroadcastTrigger', () => {
    it('should throw an error if context is null', () => {
      // @ts-expect-error
      expect(() => evaluateAlertBroadcastTrigger(null, true)).toThrow('Invalid parameters provided');
    });

    it('should throw an error if isHighSeverityAlert is not a boolean', () => {
      // @ts-expect-error
      expect(() => evaluateAlertBroadcastTrigger(mockContext, 'true')).toThrow('Invalid parameters provided');
    });

    it('should return not triggered if not high severity', () => {
      const result = evaluateAlertBroadcastTrigger(mockContext, false);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.reason).toBe('Standard notification level');
    });

    it('should return triggered if high severity', () => {
      const result = evaluateAlertBroadcastTrigger(mockContext, true);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(10);
      expect(result.reason).toBe('Urgent fraud alert broadcast triggered to security operations center');
    });
  });

  describe('evaluateSilentModeCheck', () => {
    it('should throw an error if context is null', () => {
      // @ts-expect-error
      expect(() => evaluateSilentModeCheck(null, true)).toThrow('Invalid parameters provided');
    });

    it('should throw an error if isSilentMode is not a boolean', () => {
      // @ts-expect-error
      expect(() => evaluateSilentModeCheck(mockContext, 1)).toThrow('Invalid parameters provided');
    });

    it('should return not triggered if not silent mode', () => {
      const result = evaluateSilentModeCheck(mockContext, false);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
      expect(result.reason).toBe('Alert notifications active');
    });

    it('should return triggered if silent mode', () => {
      const result = evaluateSilentModeCheck(mockContext, true);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(0);
      expect(result.reason).toBe('Merchant operating in silent audit logging mode (no customer alerts)');
    });
  });
});
