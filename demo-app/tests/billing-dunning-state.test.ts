import { describe, it, expect } from 'vitest';
import { advanceDunningState, recoverDunning, isDunningActive } from '../src/billing-dunning-state.js';
import { DunningState } from '../src/billing-types.js';

describe('billing-dunning-state', () => {
  describe('advanceDunningState', () => {
    it('should throw an error if state is not retrying', () => {
      const state: DunningState = {
        subscriptionId: 'sub_1',
        failedAttempts: 0,
        nextRetryTimestamp: 0,
        status: 'suspended'
      };
      expect(() => advanceDunningState(state, 3, 1000)).toThrow('Can only advance dunning for subscriptions in retrying state');
    });

    it('should advance to suspended when maxAttempts reached', () => {
      const state: DunningState = {
        subscriptionId: 'sub_1',
        failedAttempts: 2,
        nextRetryTimestamp: 100,
        status: 'retrying'
      };
      const result = advanceDunningState(state, 3, 1000);
      expect(result.failedAttempts).toBe(3);
      expect(result.status).toBe('suspended');
      expect(result.nextRetryTimestamp).toBe(0);
    });

    it('should continue retrying if below maxAttempts', () => {
      const state: DunningState = {
        subscriptionId: 'sub_1',
        failedAttempts: 1,
        nextRetryTimestamp: 100,
        status: 'retrying'
      };
      // calculateBackoff(2, 1000) = 1000 * 2 * 2 = 4000
      const result = advanceDunningState(state, 3, 1000);
      expect(result.failedAttempts).toBe(2);
      expect(result.status).toBe('retrying');
      expect(result.nextRetryTimestamp).toBe(4000);
    });
  });

  describe('recoverDunning', () => {
    it('should throw an error if already recovered', () => {
      const state: DunningState = {
        subscriptionId: 'sub_1',
        failedAttempts: 0,
        nextRetryTimestamp: 0,
        status: 'recovered'
      };
      expect(() => recoverDunning(state)).toThrow('Already recovered');
    });

    it('should recover from retrying', () => {
      const state: DunningState = {
        subscriptionId: 'sub_1',
        failedAttempts: 2,
        nextRetryTimestamp: 100,
        status: 'retrying'
      };
      const result = recoverDunning(state);
      expect(result.status).toBe('recovered');
      expect(result.failedAttempts).toBe(0);
      expect(result.nextRetryTimestamp).toBe(0);
    });

    it('should recover from suspended', () => {
      const state: DunningState = {
        subscriptionId: 'sub_1',
        failedAttempts: 3,
        nextRetryTimestamp: 0,
        status: 'suspended'
      };
      const result = recoverDunning(state);
      expect(result.status).toBe('recovered');
      expect(result.failedAttempts).toBe(0);
      expect(result.nextRetryTimestamp).toBe(0);
    });
  });

  describe('isDunningActive', () => {
    it('should return true for retrying', () => {
      const state: DunningState = {
        subscriptionId: 'sub_1',
        failedAttempts: 0,
        nextRetryTimestamp: 0,
        status: 'retrying'
      };
      expect(isDunningActive(state)).toBe(true);
    });

    it('should return false for suspended', () => {
      const state: DunningState = {
        subscriptionId: 'sub_1',
        failedAttempts: 3,
        nextRetryTimestamp: 0,
        status: 'suspended'
      };
      expect(isDunningActive(state)).toBe(false);
    });

    it('should return false for recovered', () => {
      const state: DunningState = {
        subscriptionId: 'sub_1',
        failedAttempts: 0,
        nextRetryTimestamp: 0,
        status: 'recovered'
      };
      expect(isDunningActive(state)).toBe(false);
    });
  });
});
