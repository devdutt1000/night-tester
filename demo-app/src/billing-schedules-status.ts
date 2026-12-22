export function validateScheduleStatusTransition(
  currentStatus: 'active' | 'paused' | 'completed' | 'canceled',
  targetStatus: 'active' | 'paused' | 'completed' | 'canceled'
): boolean {
  if (currentStatus === targetStatus) {
    throw new Error('Current and target status cannot be the same');
  }
  if (currentStatus === 'completed' || currentStatus === 'canceled') {
    throw new Error('Cannot transition a completed or canceled schedule');
  }
  return true;
}

export function computeRemainingScheduleInstallments(
  totalInstallments: number,
  completedInstallments: number
): number {
  if (totalInstallments <= 0 || completedInstallments < 0) {
    throw new Error('Invalid installment counts');
  }
  const remaining = totalInstallments - completedInstallments;
  return remaining < 0 ? 0 : remaining;
}

export function formatScheduleStatusMessage(status: string): string {
  return `Schedule status updated to: ${status}`;
}
