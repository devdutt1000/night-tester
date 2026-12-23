import { describe, it, expect } from 'vitest';
import {
  evaluateSessionDuration,
  evaluateMouseMovementPresence,
  evaluatePasteEventCount,
} from '../src/fraud-session-behavior.js';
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
  merchantId: 'merchant-1',
};

describe('evaluateSessionDuration', () => {
  it('should return low risk for normal duration', () => {
    const result = evaluateSessionDuration(mockContext, 45);
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });

  it('should return medium risk for fast checkout', () => {
    const result = evaluateSessionDuration(mockContext, 20);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(20);
  });

  it('should return high risk for extremely fast checkout', () => {
    const result = evaluateSessionDuration(mockContext, 5);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(40);
  });

  it('should throw error for invalid duration', () => {
    expect(() => evaluateSessionDuration(mockContext, -1)).toThrow();
  });
});

describe('evaluateMouseMovementPresence', () => {
  it('should return low risk when mouse movement is detected', () => {
    const result = evaluateMouseMovementPresence(mockContext, true);
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });

  it('should return moderate risk when no mouse movement is detected', () => {
    const result = evaluateMouseMovementPresence(mockContext, false);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(30);
  });

  it('should throw error if context is null', () => {
    expect(() => evaluateMouseMovementPresence(null as any, true)).toThrow();
  });
});

describe('evaluatePasteEventCount', () => {
  it('should return low risk for standard typing', () => {
    const result = evaluatePasteEventCount(mockContext, 1);
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });

  it('should return risk for multiple pastes', () => {
    const result = evaluatePasteEventCount(mockContext, 4);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(20);
  });

  it('should throw error for invalid paste count', () => {
    expect(() => evaluatePasteEventCount(mockContext, -1)).toThrow();
  });
});
