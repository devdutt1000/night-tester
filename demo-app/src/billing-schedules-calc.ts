export function calculateScheduleTotal(
  baseAmountCents: number,
  occurrences: number,
  stepMultiplier: number
): number {
  if (baseAmountCents < 0 || occurrences <= 0 || stepMultiplier < 0) {
    throw new Error('Invalid parameters for schedule total calculation');
  }
  let total = 0;
  let currentAmount = baseAmountCents;
  for (let i = 0; i < occurrences; i++) {
    total += currentAmount;
    currentAmount = Math.round(currentAmount * stepMultiplier);
  }
  return total;
}

export function splitScheduleAmount(totalCents: number, installments: number): number[] {
  if (totalCents <= 0 || installments <= 0) {
    throw new Error('Total and installments must be positive');
  }
  const base = Math.floor(totalCents / installments);
  const remainder = totalCents % installments;
  const result: number[] = [];
  for (let i = 0; i < installments; i++) {
    result.push(i < remainder ? base + 1 : base);
  }
  return result;
}

export function validateScheduleTerms(installments: number, intervalDays: number): boolean {
  if (installments < 1 || installments > 120) {
    throw new Error('Installments must be between 1 and 120');
  }
  if (intervalDays < 1 || intervalDays > 365) {
    throw new Error('Interval days must be between 1 and 365');
  }
  return true;
}
