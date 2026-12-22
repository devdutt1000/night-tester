import { WarehouseItem } from './warehouse-types.js';

export function validateInventoryDiscrepancy(systemQty: number, physicalQty: number): boolean {
  if (systemQty < 0 || physicalQty < 0) {
    throw new Error('Quantities cannot be negative');
  }
  return systemQty === physicalQty;
}

export function calculateDiscrepancyPercentage(systemQty: number, physicalQty: number): number {
  if (systemQty < 0 || physicalQty < 0) {
    throw new Error('Quantities cannot be negative');
  }
  if (systemQty === 0) {
    return physicalQty === 0 ? 0 : 100;
  }
  const diff = Math.abs(systemQty - physicalQty);
  const percentage = (diff / systemQty) * 100;
  return Math.round(percentage * 100) / 100;
}

export function requiresInventoryAudit(systemQty: number, physicalQty: number, thresholdPercent: number): boolean {
  if (thresholdPercent < 0) {
    throw new Error('Threshold percent cannot be negative');
  }
  const discPercent = calculateDiscrepancyPercentage(systemQty, physicalQty);
  return discPercent > thresholdPercent;
}
