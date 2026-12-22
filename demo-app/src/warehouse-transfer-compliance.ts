import { WarehouseItem } from './warehouse-types.js';

export function validateTransferCompliance(item: WarehouseItem, targetZone: string): boolean {
  if (!item || !targetZone) {
    throw new Error('Item and target zone required');
  }
  if (targetZone.toUpperCase() === 'HAZARD' && !item.sku.startsWith('HAZ-')) {
    return false; // Non-hazard SKUs not allowed in hazard zone
  }
  if (item.weightKg > 100 && targetZone.toUpperCase() === 'MEZZANINE') {
    return false; // Heavy items not allowed on mezzanine level
  }
  return true;
}

export function filterCompliantTransferItems(items: WarehouseItem[], targetZone: string): WarehouseItem[] {
  if (!items || !targetZone) {
    throw new Error('Items and target zone required');
  }
  return items.filter(i => validateTransferCompliance(i, targetZone));
}

export function calculateTransferComplianceRiskScore(items: WarehouseItem[]): number {
  if (!items) {
    throw new Error('Items required');
  }
  let score = 0;
  for (const item of items) {
    if (item.isFragile) {
      score += 2;
    }
    if (item.weightKg > 50) {
      score += 5;
    }
  }
  return score;
}
