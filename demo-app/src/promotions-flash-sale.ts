export function evaluateFlashSaleWindow(currentTimeString: string, startTimeString: string, endTimeString: string): boolean {
  if (!currentTimeString || !startTimeString || !endTimeString) {
    throw new Error('Time strings are required');
  }

  const current = Date.parse(currentTimeString);
  const start = Date.parse(startTimeString);
  const end = Date.parse(endTimeString);

  if (isNaN(current) || isNaN(start) || isNaN(end)) {
    throw new Error('Invalid date format passed to flash sale window');
  }

  return current >= start && current <= end;
}

export function calculateFlashSaleTimeRemaining(currentTimeString: string, endTimeString: string): number {
  const current = Date.parse(currentTimeString);
  const end = Date.parse(endTimeString);

  if (isNaN(current) || isNaN(end)) {
    throw new Error('Invalid date format');
  }

  return Math.max(0, end - current);
}

export function isFlashSaleUpcoming(currentTimeString: string, startTimeString: string): boolean {
  const current = Date.parse(currentTimeString);
  const start = Date.parse(startTimeString);

  if (isNaN(current) || isNaN(start)) {
    throw new Error('Invalid date format');
  }

  return current < start;
}
