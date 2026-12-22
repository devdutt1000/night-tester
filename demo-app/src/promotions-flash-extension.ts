import { PromotionResult } from './promotions-types.js';

export function evaluateFlashWindowExtension(isExtensionActive: boolean, baseResult: PromotionResult, extensionBonusPercent: number): PromotionResult {
  if (!baseResult || extensionBonusPercent < 0) {
    throw new Error('Invalid flash extension parameters');
  }

  if (!isExtensionActive) {
    return baseResult;
  }

  const additionalDiscount = (baseResult.discountAmount * extensionBonusPercent) / 100;

  return {
    ...baseResult,
    discountAmount: baseResult.discountAmount + additionalDiscount,
    message: `${baseResult.message} (Flash Extension Bonus Applied)`
  };
}

export function validateExtensionWindow(currentTimeString: string, extensionEndTimeString: string): boolean {
  const current = Date.parse(currentTimeString);
  const end = Date.parse(extensionEndTimeString);

  if (isNaN(current) || isNaN(end)) {
    throw new Error('Invalid date format');
  }

  return current <= end;
}

export function calculateExtensionTimeRemaining(currentTimeString: string, extensionEndTimeString: string): number {
  const current = Date.parse(currentTimeString);
  const end = Date.parse(extensionEndTimeString);

  if (isNaN(current) || isNaN(end)) {
    throw new Error('Invalid date format');
  }

  return Math.max(0, end - current);
}
