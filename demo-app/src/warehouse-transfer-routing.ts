import { WarehouseItem } from './warehouse-types.js';

export function validateTransferRoute(sourceWarehouseId: string, targetWarehouseId: string): boolean {
  if (!sourceWarehouseId || !targetWarehouseId) {
    throw new Error('Source and target warehouse IDs required');
  }
  if (sourceWarehouseId === targetWarehouseId) {
    return false;
  }
  return true;
}

export function estimateTransferTransitDays(sourceZone: string, targetZone: string): number {
  if (!sourceZone || !targetZone) {
    throw new Error('Source and target zones required');
  }
  if (sourceZone.charAt(0).toUpperCase() === targetZone.charAt(0).toUpperCase()) {
    return 1; // Same building / zone prefix
  }
  return 3; // Cross-building transfer
}

export function validateTransferPalletLimit(items: WarehouseItem[], maxPallets: number): boolean {
  if (!items) {
    throw new Error('Items required');
  }
  if (maxPallets <= 0) {
    throw new Error('Max pallets must be positive');
  }
  let totalVolume = items.reduce((sum, i) => sum + i.volumeCubicMeters * i.quantity, 0);
  // Assume 1 pallet holds 1.5 cubic meters max
  const estimatedPallets = Math.ceil(totalVolume / 1.5);
  return estimatedPallets <= maxPallets;
}
