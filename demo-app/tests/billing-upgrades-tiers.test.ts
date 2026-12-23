import { describe, it, expect } from 'vitest';
import {
  validateUpgradeTargetTier,
  computeUpgradeTierDifference,
  formatUpgradeTierSummary,
} from '../src/billing-upgrades-tiers.js';

describe('billing-upgrades-tiers', () => {
  describe('validateUpgradeTargetTier', () => {
    it('should return true for valid distinct positive tier ranks', () => {
      expect(validateUpgradeTargetTier(1, 2)).toBe(true);
      expect(validateUpgradeTargetTier(3, 1)).toBe(true);
    });

    it('should throw if currentTierRank is less than 1', () => {
      expect(() => validateUpgradeTargetTier(0, 2)).toThrow('Tier ranks must be positive integers');
      expect(() => validateUpgradeTargetTier(-1, 2)).toThrow('Tier ranks must be positive integers');
    });

    it('should throw if targetTierRank is less than 1', () => {
      expect(() => validateUpgradeTargetTier(1, 0)).toThrow('Tier ranks must be positive integers');
      expect(() => validateUpgradeTargetTier(1, -5)).toThrow('Tier ranks must be positive integers');
    });

    it('should throw if currentTierRank and targetTierRank are equal', () => {
      expect(() => validateUpgradeTargetTier(2, 2)).toThrow('Cannot upgrade or downgrade to the same tier rank');
      expect(() => validateUpgradeTargetTier(1, 1)).toThrow('Cannot upgrade or downgrade to the same tier rank');
    });
  });

  describe('computeUpgradeTierDifference', () => {
    it('should compute positive difference for upgrade', () => {
      expect(computeUpgradeTierDifference(1, 3)).toBe(2);
      expect(computeUpgradeTierDifference(2, 5)).toBe(3);
    });

    it('should compute negative difference for downgrade', () => {
      expect(computeUpgradeTierDifference(3, 1)).toBe(-2);
      expect(computeUpgradeTierDifference(5, 2)).toBe(-3);
    });

    it('should throw if validation fails', () => {
      expect(() => computeUpgradeTierDifference(1, 1)).toThrow('Cannot upgrade or downgrade to the same tier rank');
      expect(() => computeUpgradeTierDifference(0, 2)).toThrow('Tier ranks must be positive integers');
    });
  });

  describe('formatUpgradeTierSummary', () => {
    it('should format upgrade summary correctly', () => {
      expect(formatUpgradeTierSummary(1, 3)).toBe('Tier movement: upgrade by 2 levels.');
    });

    it('should format downgrade summary correctly', () => {
      expect(formatUpgradeTierSummary(3, 1)).toBe('Tier movement: downgrade by 2 levels.');
    });

    it('should throw if underlying validation or computation fails', () => {
      expect(() => formatUpgradeTierSummary(2, 2)).toThrow('Cannot upgrade or downgrade to the same tier rank');
    });
  });
});
