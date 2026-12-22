import { WarehouseItem } from './warehouse-types.js';

export function validateConsignmentOwnership(item: WarehouseItem, supplierId: string): boolean {
  if (!item || !supplierId) {
    throw new Error('Item and supplier ID required');
  }
  if (!supplierId.startsWith('SUP-')) {
    return false;
  }
  return item.quantity >= 0;
}

export function calculateConsignmentPayout(item: WarehouseItem, agreedUnitPrice: number, soldQuantity: number): number {
  if (!item || agreedUnitPrice < 0 || soldQuantity < 0) {
    throw new Error('Valid item, unit price and sold quantity required');
  }
  if (soldQuantity > item.quantity) {
    throw new Error('Sold quantity cannot exceed available consignment stock');
  }
  const payout = soldQuantity * agreedUnitPrice;
  return Math.round(payout * 100) / 100;
}

export function validateConsignmentSettlementPeriod(daysActive: number, maxConsignmentDays: number): boolean {
  if (daysActive < 0 || maxConsignmentDays < 0) {
    throw new Error('Days cannot be negative');
  }
  return daysActive <= maxConsignmentDays;
}
