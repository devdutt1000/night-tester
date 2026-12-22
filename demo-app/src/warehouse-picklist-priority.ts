import { PickListItem } from './warehouse-types.js';

export function prioritizePickListUrgency(items: PickListItem[], expressSkuPrefixes: string[]): PickListItem[] {
  if (!items) {
    throw new Error('Items required');
  }
  if (!expressSkuPrefixes) {
    throw new Error('Express prefixes required');
  }

  const copy = [...items];
  copy.sort((a, b) => {
    const aExpress = expressSkuPrefixes.some(p => a.sku.startsWith(p));
    const bExpress = expressSkuPrefixes.some(p => b.sku.startsWith(p));
    if (aExpress && !bExpress) return -1;
    if (!aExpress && bExpress) return 1;
    return a.sequence - b.sequence;
  });
  return copy;
}

export function filterExpressPickItems(items: PickListItem[], expressSkuPrefixes: string[]): PickListItem[] {
  if (!items || !expressSkuPrefixes) {
    throw new Error('Items and prefixes required');
  }
  return items.filter(i => expressSkuPrefixes.some(p => i.sku.startsWith(p)));
}

export function validatePickSequenceContinuity(items: PickListItem[]): boolean {
  if (!items) {
    throw new Error('Items required');
  }
  const sorted = [...items].sort((a, b) => a.sequence - b.sequence);
  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i].sequence < 0) {
      return false;
    }
  }
  return true;
}
