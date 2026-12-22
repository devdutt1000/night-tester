export function validateMeteringWindow(startEpoch: number, endEpoch: number): boolean {
  if (startEpoch <= 0 || endEpoch <= 0) {
    throw new Error('Epoch timestamps must be positive');
  }
  if (startEpoch >= endEpoch) {
    throw new Error('Start epoch must be earlier than end epoch');
  }
  return true;
}

export function computeUsageAggregationRate(totalUsage: number, durationSeconds: number): number {
  if (totalUsage < 0 || durationSeconds <= 0) {
    throw new Error('Invalid usage aggregation parameters');
  }
  return Math.round((totalUsage / durationSeconds) * 3600);
}

export function formatUsageMetricName(metric: string): string {
  if (!metric || metric.trim() === '') {
    throw new Error('Metric name cannot be empty');
  }
  return metric.toLowerCase().replace(/[^a-z0-9_]/g, '_');
}
