import { WarehouseItem } from './warehouse-types.js';

export function validateBarcodeFormat(barcode: string): boolean {
  if (!barcode || typeof barcode !== 'string') {
    return false;
  }
  const trimmed = barcode.trim();
  if (trimmed.length < 8 || trimmed.length > 20) {
    return false;
  }
  return /^[A-Z0-9-]+$/i.test(trimmed);
}

export function generateItemBarcode(item: WarehouseItem): string {
  if (!item || !item.sku) {
    throw new Error('Item and SKU required for barcode generation');
  }
  const cleanSku = item.sku.replace(/[^A-Z0-9]/gi, '').toUpperCase();
  return `BC-${cleanSku}-${item.zone.toUpperCase()}`;
}

export function validateBarcodeMatch(item: WarehouseItem, scannedBarcode: string): boolean {
  if (!item || !scannedBarcode) {
    throw new Error('Item and scanned barcode required');
  }
  const expected = generateItemBarcode(item);
  return expected.toUpperCase() === scannedBarcode.trim().toUpperCase();
}
