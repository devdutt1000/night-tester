import { PickListItem } from './warehouse-types.js';

export function calculatePickZoneCoverage(items: PickListItem[]): string[] {
  if (!items) {
    throw new Error('Items required');
  }
  const zones = new Set<string>();
  for (const item of items) {
    if (!item.binId) {
      throw new Error('Bin ID required for zone determination');
    }
    const zonePrefix = item.binId.charAt(0).toUpperCase();
    zones.add(zonePrefix);
  }
  return Array.from(zones).sort((a, b) => a.localeCompare(b));
}

export function validateMultiZonePickList(items: PickListItem[]): boolean {
  const zones = calculatePickZoneCoverage(items);
  if (zones.length > 3) {
    return false; // Too many zones for a single picker trip
  }
  return true;
}

export function sortPickListByZone(items: PickListItem[]): PickListItem[] {
  if (!items) {
    throw new Error('Items required');
  }
  const copy = [...items];
  copy.sort((a, b) => {
    const zoneA = a.binId.charAt(0).toUpperCase();
    const zoneB = b.binId.charAt(0).toUpperCase();
    if (zoneA !== zoneB) {
      return zoneA.localeCompare(zoneB);
    }
    return a.sequence - b.sequence;
  });
  return copy;
}
