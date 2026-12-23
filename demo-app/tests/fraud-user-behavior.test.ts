import { describe, it, expect } from 'vitest';
import { evaluateEmailDomainRisk, evaluateAccountAge, evaluatePasswordResetVelocity } from '../src/fraud-user-behavior.js';
import { TransactionContext } from '../src/fraud-types.js';

const mockContext: TransactionContext = {
  transactionId: 'tx-123',
  userId: 'user-1',
  amount: 100,
  currency: 'USD',
  ipAddress: '127.0.0.1',
  deviceFingerprint: 'device-abc',
  billingCountry: 'US',
  shippingCountry: 'US',
  cardBin: '123456',
  timestamp: '2023-01-01T00:00:00Z',
  merchantId: 'm-1'
};

describe('evaluateEmailDomainRisk', () => {
  it('should throw an error if context or email is invalid', () => {
    expect(() => evaluateEmailDomainRisk(null as any, 'test@test.com')).toThrow();
    expect(() => evaluateEmailDomainRisk(mockContext, '')).toThrow();
    expect(() => evaluateEmailDomainRisk(mockContext, 'invalid-email')).toThrow();
  });

  it('should identify disposable email domains', () => {
    const result = evaluateEmailDomainRisk(mockContext, 'user@tempmail.com');
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(55);
  });

  it('should flag high-risk TLDs', () => {
    const result = evaluateEmailDomainRisk(mockContext, 'user@test.xyz');
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(20);
    expect(result.reason).toContain('.xyz');
  });

  it('should return low risk for standard domains', () => {
    const result = evaluateEmailDomainRisk(mockContext, 'user@gmail.com');
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });
});

describe('evaluateAccountAge', () => {
  it('should throw an error for invalid accountAgeDays', () => {
    expect(() => evaluateAccountAge(mockContext, -1)).toThrow();
    expect(() => evaluateAccountAge(null as any, 1)).toThrow();
  });

  it('should flag brand new users (0 days)', () => {
    const result = evaluateAccountAge(mockContext, 0);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(30);
  });

  it('should flag new users (less than 7 days)', () => {
    const result = evaluateAccountAge(mockContext, 5);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(20);
  });

  it('should not flag established users (7 days or more)', () => {
    const result = evaluateAccountAge(mockContext, 7);
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });
});

describe('evaluatePasswordResetVelocity', () => {
  it('should throw an error for invalid input', () => {
    expect(() => evaluatePasswordResetVelocity(mockContext, -1)).toThrow();
    expect(() => evaluatePasswordResetVelocity(null as any, 1)).toThrow();
  });

  it('should trigger if there are more than 2 recent resets', () => {
    const result = evaluatePasswordResetVelocity(mockContext, 3);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(35);
  });

  it('should not trigger if there are 2 or fewer recent resets', () => {
    const result = evaluatePasswordResetVelocity(mockContext, 2);
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });
});
