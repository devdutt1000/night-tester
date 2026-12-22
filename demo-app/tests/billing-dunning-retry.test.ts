import { describe, it, expect } from 'vitest';
import { initializeDunning, calculateNextRetryDelay, shouldSuspendSubscription } from '../src/billing-dunning-retry.js';

describe('billing-dunning-retry', () => {
  describe('initializeDunning', () => {
    it('should correctly initialize dunning state', () => {
      const state = initializeDunning('sub-123', 60);
      expect(state).toEqual({
        subscriptionId: 'sub-123',
        failedAttempts: 1,
        nextRetryTimestamp: 60,
        status: 'retrying'
      });
    });

    it('should throw error if subscriptionId is empty', () => {
      expect(() => initializeDunning('', 60)).toThrow('Subscription ID is required');
    });

    it('should throw error if initialRetryDelaySeconds is non-positive', () => {
      expect(() => initializeDunning('sub-123', 0)).toThrow('Initial retry delay must be positive');
      expect(() => initializeDunning('sub-123', -10)).toThrow('Initial retry delay must be positive');
    });
  });

  describe('calculateNextRetryDelay', () => {
    it('should calculate exponential retry delay', () => {
      expect(calculateNextRetryDelay(1, 60)).toBe(60);
      expect(calculateNextRetryDelay(2, 60)).toBe(120);
      expect(calculateNextRetryDelay(3, 60)).toBe(240);
    });

    it('should throw error if currentAttempts is less than 1', () => {
      expect(() => calculateNextRetryDelay(0, 60)).toThrow('Attempts must be at least 1');
    });

    it('should throw error if baseDelaySeconds is non-positive', () => {
      expect(() => calculateNextRetryDelay(1, 0)).toThrow('Base delay must be positive');
      expect(() => calculateNextRetryDelay(1, -1)).toThrow('Base delay must be positive');
    });
  });

  describe('shouldSuspendSubscription', () => {
    it('should return true if attempts reach max', () => {
      expect(shouldSuspendSubscription(3, 3)).toBe(true);
      expect(shouldSuspendSubscription(5, 3)).toBe(true);
    });

    it('should return false if attempts are below max', () => {
      expect(shouldSuspendSubscription(2, 3)).toBe(false);
    });

    it('should throw error if maxAttempts is less than 1', () => {
      expect(() => shouldSuspendSubscription(1, 0)).toThrow('Max attempts must be at least 1');
      expect(() => shouldSuspendSubscription(1, -1)).toThrow('Max attempts must be at least 1');
    });
  });
});
