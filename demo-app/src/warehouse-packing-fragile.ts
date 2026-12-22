import { WarehouseItem, PackingBox } from './warehouse-types.js';

export function requiresFragileHandling(items: WarehouseItem[]): boolean {
  if (!items) {
    throw new Error('Items list required');
  }
  return items.some(i => i.isFragile);
}

export function validateFragileBoxRequirements(items: WarehouseItem[], box: PackingBox): boolean {
  if (!items || !box) {
    throw new Error('Items and box required');
  }
  const hasFragile = requiresFragileHandling(items);
  if (hasFragile) {
    // Fragile items need extra headroom in the box volume
    const totalVolume = items.reduce((sum, i) => sum + i.volumeCubicMeters * i.quantity, 0);
    const boxVolume = (box.lengthCm * box.widthCm * box.heightCm) / 1000000;
    if (totalVolume > boxVolume * 0.75) {
      return false; // Not enough room for bubble wrap / padding
    }
  }
  return true;
}

export function selectPaddingMaterial(items: WarehouseItem[]): string {
  if (!items) {
    throw new Error('Items required');
  }
  if (requiresFragileHandling(items)) {
    return 'HeavyDutyBubbleWrap';
  }
  const totalWeight = items.reduce((sum, i) => sum + i.weightKg * i.quantity, 0);
  if (totalWeight > 20) {
    return 'CorrugatedPaperPads';
  }
  return 'StandardAirPillows';
}
