export function generateScheduleDates(
  startTimestamp: number,
  intervalCount: number,
  intervalType: 'month' | 'year'
): number[] {
  if (startTimestamp <= 0) {
    throw new Error('Start timestamp must be positive');
  }
  if (intervalCount <= 0 || intervalCount > 60) {
    throw new Error('Invalid interval count');
  }
  const dates: number[] = [];
  const SECONDS_PER_DAY = 86400;
  const stepDays = intervalType === 'month' ? 30 : 365;
  
  let current = startTimestamp;
  for (let i = 0; i < intervalCount; i++) {
    dates.push(current);
    current += stepDays * SECONDS_PER_DAY;
  }
  return dates;
}

export function validateScheduleAnchor(anchorDay: number): boolean {
  if (anchorDay < 1 || anchorDay > 31) {
    throw new Error('Anchor day must be between 1 and 31');
  }
  return true;
}

export function alignTimestampToAnchor(timestamp: number, anchorDay: number): number {
  validateScheduleAnchor(anchorDay);
  if (timestamp <= 0) {
    throw new Error('Timestamp must be positive');
  }
  const SECONDS_PER_DAY = 86400;
  const daysSinceEpoch = Math.floor(timestamp / SECONDS_PER_DAY);
  const remainder = daysSinceEpoch % 30;
  const targetOffset = anchorDay - 1;
  const adjustmentDays = targetOffset - remainder;
  return timestamp + (adjustmentDays * SECONDS_PER_DAY);
}
