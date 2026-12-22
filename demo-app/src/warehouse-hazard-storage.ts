import { WarehouseItem } from './warehouse-types.js';

export function validateHazardousStorage(item: WarehouseItem, zone: string): boolean {
  if (!item || !zone) {
    throw new Error('Item and zone required');
  }
  const isHazSku = item.sku.toUpperCase().startsWith('HAZ-');
  const isHazZone = zone.toUpperCase() === 'HAZARD';
  if (isHazSku && !isHazZone) {
    return false; // Hazmat items must be in hazard zone
  }
  if (!isHazSku && isHazZone) {
    return false; // Non-hazmat items not allowed in hazard zone
  }
  return true;
}

export function calculateHazardousInsuranceSurcharge(items: WarehouseItem[]): number {
  if (!items) {
    throw new Error('Items required');
  }
  let surcharge = 0;
  for (const item of items) {
    if (item.sku.toUpperCase().startsWith('HAZ-')) {
      surcharge += item.weightKg * 3.50;
    }
  }
  return Math.round(surcharge * 100) / 100;
}

export function filterHazardousItems(items: WarehouseItem[]): WarehouseItem[] {
  if (!items) {
    throw new Error('Items required');
  }
  return items.filter(i => i.sku.toUpperCase().startsWith('HAZ-'));
}
