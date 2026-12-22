export function validatePlanMetadata(metadata: Record<string, string>): boolean {
  if (!metadata || typeof metadata !== 'object') {
    throw new Error('Metadata must be a valid object');
  }
  const keys = Object.keys(metadata);
  if (keys.length > 50) {
    throw new Error('Too many metadata keys (maximum 50)');
  }
  for (const key of keys) {
    if (!key || key.trim() === '') {
      throw new Error('Metadata key cannot be empty');
    }
  }
  return true;
}

export function sanitizePlanDescription(description: string): string {
  if (!description) {
    return '';
  }
  return description.trim().slice(0, 500);
}

export function formatPlanBadge(planName: string, isPopular: boolean): string {
  if (!planName) {
    throw new Error('Plan name required');
  }
  return isPopular ? `${planName} [POPULAR]` : planName;
}
