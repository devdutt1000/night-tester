import { WarehouseItem } from './warehouse-types.js';

export function validateTemperatureRequirement(item: WarehouseItem, targetTempCelsius: number): boolean {
  if (!item) {
    throw new Error('Item required');
  }
  const skuUpper = item.sku.toUpperCase();
  if (skuUpper.startsWith('COLD-')) {
    return targetTempCelsius >= 2 && targetTempCelsius <= 8;
  }
  if (skuUpper.startsWith('FROZEN-')) {
    return targetTempCelsius <= -18;
  }
  return true;
}

export function categorizeColdChainItem(item: WarehouseItem): 'ambient' | 'refrigerated' | 'frozen' {
  if (!item) {
    throw new Error('Item required');
  }
  const skuUpper = item.sku.toUpperCase();
  if (skuUpper.startsWith('COLD-')) {
    return 'refrigerated';
  }
  if (skuUpper.startsWith('FROZEN-')) {
    return 'frozen';
  }
  return 'ambient';
}

export function validateColdChainContinuity(recordedTemperatures: number[], maxAllowedExcursions: number): boolean {
  if (!recordedTemperatures) {
    throw new Error('Recorded temperatures required');
  }
  if (maxAllowedExcursions < 0) {
    throw new Error('Max excursions cannot be negative');
  }
  let excursions = 0;
  for (const temp of recordedTemperatures) {
    if (temp > 8.0) {
      excursions++;
    }
  }
  return excursions <= maxAllowedExcursions;
}
