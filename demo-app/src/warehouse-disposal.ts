import { WarehouseItem } from './warehouse-types.js';

export function validateDisposalCompliance(item: WarehouseItem, disposalMethod: string): boolean {
  if (!item || !disposalMethod) {
    throw new Error('Item and disposal method required');
  }
  const methodUpper = disposalMethod.toUpperCase();
  const isHaz = item.sku.toUpperCase().startsWith('HAZ-');

  if (isHaz && methodUpper !== 'HAZARDOUS_INCINERATION') {
    return false; // Hazardous items require specialized incineration
  }
  return true;
}

export function calculateDisposalFee(item: WarehouseItem, disposalMethod: string): number {
  if (!item || !disposalMethod) {
    throw new Error('Item and disposal method required');
  }
  let baseFee = item.weightKg * 2.0;
  if (disposalMethod.toUpperCase() === 'HAZARDOUS_INCINERATION') {
    baseFee *= 4.0;
  }
  return Math.round(baseFee * 100) / 100;
}

export function validateDisposalAuthorization(authorizedBy: string): boolean {
  if (!authorizedBy || typeof authorizedBy !== 'string') {
    return false;
  }
  return authorizedBy.trim().startsWith(CYA_PREFIX());
}

function CYA_PREFIX(): string {
  return 'AUTH-';
}
