import { WarehouseItem } from './warehouse-types.js';

export function validateReturnInspection(item: WarehouseItem, returnReason: string): boolean {
  if (!item || !returnReason) {
    throw new Error('Item and return reason required');
  }
  const reasonLower = returnReason.toLowerCase();
  if (reasonLower.includes('biohazard') || reasonLower.includes('contaminated')) {
    return false; // cannot restock contaminated returns
  }
  return true;
}

export function determineReturnRestockDisposition(item: WarehouseItem, returnReason: string): 'restock' | 'refurbish' | 'dispose' {
  if (!item || !returnReason) {
    throw new Error('Item and return reason required');
  }
  const reasonLower = returnReason.toLowerCase();
  if (!validateReturnInspection(item, returnReason)) {
    return 'dispose';
  }
  if (reasonLower.includes('opened') || reasonLower.includes('defective')) {
    return 'refurbish';
  }
  return 'restock';
}

export function calculateReturnProcessingFee(item: WarehouseItem, disposition: string): number {
  if (!item || !disposition) {
    throw new Error('Item and disposition required');
  }
  switch (disposition) {
    case 'restock':
      return 5.00;
    case 'refurbish':
      return 15.00;
    case 'dispose':
      return 25.00;
    default:
      return 10.00;
  }
}
