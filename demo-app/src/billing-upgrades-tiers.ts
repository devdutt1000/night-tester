export function validateUpgradeTargetTier(currentTierRank: number, targetTierRank: number): boolean {
  if (currentTierRank < 1 || targetTierRank < 1) {
    throw new Error('Tier ranks must be positive integers');
  }
  if (currentTierRank === targetTierRank) {
    throw new Error('Cannot upgrade or downgrade to the same tier rank');
  }
  return true;
}

export function computeUpgradeTierDifference(currentTierRank: number, targetTierRank: number): number {
  validateUpgradeTargetTier(currentTierRank, targetTierRank);
  return targetTierRank - currentTierRank;
}

export function formatUpgradeTierSummary(currentRank: number, targetRank: number): string {
  const diff = computeUpgradeTierDifference(currentRank, targetRank);
  const direction = diff > 0 ? 'upgrade' : 'downgrade';
  return `Tier movement: ${direction} by ${Math.abs(diff)} levels.`;
}
