import { PickListItem } from './warehouse-types.js';

export function calculatePickSequence(items: PickListItem[]): PickListItem[] {
  if (!items) {
    throw new Error('Items list required');
  }
  const copy = [...items];
  copy.sort((a, b) => {
    if (a.binId !== b.binId) {
      return a.binId.localeCompare(b.binId);
    }
    return a.sequence - b.sequence;
  });
  return copy;
}

export function validatePickListItem(item: PickListItem): boolean {
  if (!item) {
    throw new Error('Item required');
  }
  if (!item.sku || item.sku.trim() === '') {
    throw new Error('SKU cannot be empty');
  }
  if (item.quantity <= 0) {
    throw new Error('Pick quantity must be positive');
  }
  return true;
}

export function groupPickListByBin(items: PickListItem[]): Record<string, PickListItem[]> {
  if (!items) {
    throw new Error('Items list required');
  }
  const grouped: Record<string, PickListItem[]> = {};
  for (const item of items) {
    validatePickListItem(item);
    if (!grouped[item.binId]) {
      grouped[item.binId] = [];
    }
    grouped[item.binId].push(item);
  }
  return grouped;
}
