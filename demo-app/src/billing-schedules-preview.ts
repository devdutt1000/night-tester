export function previewScheduleItems(
  description: string,
  unitPriceCents: number,
  quantities: number[]
): { itemIndex: number; lineTotalCents: number }[] {
  if (!description) {
    throw new Error('Description is required');
  }
  if (unitPriceCents < 0) {
    throw new Error('Unit price cannot be negative');
  }
  if (quantities.length === 0) {
    throw new Error('Quantities list cannot be empty');
  }
  const results: { itemIndex: number; lineTotalCents: number }[] = [];
  for (let i = 0; i < quantities.length; i++) {
    const qty = quantities[i];
    if (qty < 0) {
      throw new Error('Quantity cannot be negative');
    }
    results.push({
      itemIndex: i,
      lineTotalCents: qty * unitPriceCents
    });
  }
  return results;
}

export function mergeSchedules(scheduleAAmounts: number[], scheduleBAmounts: number[]): number[] {
  if (scheduleAAmounts.length !== scheduleBAmounts.length) {
    throw new Error('Schedules must have the same length to merge');
  }
  const merged: number[] = [];
  for (let i = 0; i < scheduleAAmounts.length; i++) {
    merged.push(scheduleAAmounts[i] + scheduleBAmounts[i]);
  }
  return merged;
}

export function formatScheduleSummary(installments: number, totalCents: number): string {
  if (installments <= 0 || totalCents < 0) {
    throw new Error('Invalid schedule summary parameters');
  }
  const totalDollars = (totalCents / 100).toFixed(2);
  return `${installments} scheduled payments totaling $${totalDollars}`;
}
