export function calculateProrationHours(
  totalHoursInCycle: number,
  consumedHours: number
): number {
  if (totalHoursInCycle <= 0 || consumedHours < 0 || consumedHours > totalHoursInCycle) {
    throw new Error('Invalid hour counts');
  }
  return totalHoursInCycle - consumedHours;
}

export function computeHourlyRate(planPriceCents: number, totalHours: number): number {
  if (totalHours <= 0) {
    throw new Error('Total hours must be positive');
  }
  return Math.round(planPriceCents / totalHours);
}

export function validateHourWindow(startHour: number, endHour: number): boolean {
  if (startHour < 0 || startHour > 23 || endHour < 0 || endHour > 23) {
    throw new Error('Hours must be between 0 and 23');
  }
  if (startHour >= endHour) {
    throw new Error('Start hour must be before end hour');
  }
  return true;
}
