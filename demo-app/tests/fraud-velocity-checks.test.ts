import { describe, it, expect } from 'vitest';
import {
  evaluateVelocityByIp,
  evaluateVelocityByUser,
  evaluateDeviceFingerprintVelocity,
} from '../src/fraud-velocity-checks.js';
import { TransactionContext } from '../src/fraud-types.js';

const mockContext = {} as TransactionContext;

describe('fraud-velocity-checks', () => {
  describe('evaluateVelocityByIp', () => {
    it('throws error for invalid input', () => {
      expect(() => evaluateVelocityByIp(null as any, 0)).toThrow();
      expect(() => evaluateVelocityByIp(mockContext, -1)).toThrow();
    });

    it('returns normal for low IP count', () => {
      const result = evaluateVelocityByIp(mockContext, 5);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
    });

    it('returns moderate risk for medium IP count', () => {
      const result = evaluateVelocityByIp(mockContext, 15);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(30);
    });

    it('returns high risk for high IP count', () => {
      const result = evaluateVelocityByIp(mockContext, 25);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(50);
    });
  });

  describe('evaluateVelocityByUser', () => {
    it('throws error for invalid input', () => {
      expect(() => evaluateVelocityByUser(null as any, 0)).toThrow();
      expect(() => evaluateVelocityByUser(mockContext, -1)).toThrow();
    });

    it('returns normal for low user count', () => {
      const result = evaluateVelocityByUser(mockContext, 2);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
    });

    it('returns moderate risk for medium user count', () => {
      const result = evaluateVelocityByUser(mockContext, 4);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(25);
    });

    it('returns high risk for high user count', () => {
      const result = evaluateVelocityByUser(mockContext, 6);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(45);
    });
  });

  describe('evaluateDeviceFingerprintVelocity', () => {
    it('throws error for invalid input', () => {
      expect(() => evaluateDeviceFingerprintVelocity(null as any, 0)).toThrow();
      expect(() => evaluateDeviceFingerprintVelocity(mockContext, -1)).toThrow();
    });

    it('returns normal for low device count', () => {
      const result = evaluateDeviceFingerprintVelocity(mockContext, 5);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
    });

    it('returns high risk for high device count', () => {
      const result = evaluateDeviceFingerprintVelocity(mockContext, 10);
      expect(result.triggered).toBe(true);
      expect(result.score).toBe(40);
    });
  });
});
