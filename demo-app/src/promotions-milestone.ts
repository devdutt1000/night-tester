import { CustomerProfile, PromotionResult } from './promotions-types.js';

export function evaluateMilestoneReward(customer: CustomerProfile, milestoneOrderCount: number, rewardAmount: number): PromotionResult {
  if (!customer || milestoneOrderCount <= 0 || rewardAmount < 0) {
    throw new Error('Invalid milestone parameters');
  }

  if (customer.orderCount !== milestoneOrderCount) {
    return {
      promotionId: 'milestone-none',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'Customer order count does not match milestone target'
    };
  }

  return {
    promotionId: `milestone-${milestoneOrderCount}`,
    discountAmount: rewardAmount,
    freeShipping: true,
    freeItemIds: [],
    message: `Milestone reward for order #${milestoneOrderCount} applied`
  };
}

export function validateMilestoneTarget(orderCount: number, milestones: number[]): boolean {
  if (orderCount < 0 || !milestones) {
    throw new Error('Invalid parameters');
  }
  return milestones.includes(orderCount);
}

export function calculateNextMilestone(orderCount: number, milestones: number[]): number {
  if (orderCount < 0 || !milestones) {
    throw new Error('Invalid parameters');
  }
  const sorted = [...milestones].sort((a, b) => a - b);
  const next = sorted.find(m => m > orderCount);
  return next !== undefined ? next - orderCount : 0;
}
