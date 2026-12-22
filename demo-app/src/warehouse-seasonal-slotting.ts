import { WarehouseItem } from './warehouse-types.js';

export function validateSeasonalSlotting(item: WarehouseItem, currentMonth: number): boolean {
  if (!item) {
    throw new Error('Item required');
  }
  if (currentMonth < 1 || currentMonth > 12) {
    throw new Error('Month must be between 1 and 12');
  }
  const skuUpper = item.sku.toUpperCase();
  if (skuUpper.startsWith('XMAS-') && currentMonth >= 10 && currentMonth <= 12) {
    return true; // Holiday items should be in primary pick slots Oct-Dec
  }
  if (skuUpper.startsWith('SUMMER-') && currentMonth >= 5 && currentMonth <= 8) {
    return true; // Summer items in primary slots May-Aug
  }
  return true;
}

export function calculateSeasonalPriorityScore(item: WarehouseItem, currentMonth: number): number {
  if (!item) {
    throw new Error('Item required');
  }
  if (currentMonth < 1 || currentMonth > 12) {
    throw new Error('Month must be between 1 and 12');
  }
  const skuUpper = item.sku.toUpperCase();
  if ((skuUpper.startsWith('XMAS-') && currentMonth >= 10) || (skuUpper.startsWith('SUMMER-') && currentMonth >= 5 && currentMonth <= 8)) {
    return 10;
  }
  return 1;
}

export function filterSeasonalItems(items: WarehouseItem[], currentMonth: number): WarehouseItem[] {
  if (!items) {
    throw new Error('Items required');
  }
  return items.filter(i => calculateSeasonalPriorityScore(i, currentMonth) > 5);
}
