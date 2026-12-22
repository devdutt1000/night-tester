import { ID } from './types.js';

export interface InventoryItem {
  readonly productId: ID;
  readonly stock: number;
  readonly reserved: number;
}

export function checkStockAvailability(item: InventoryItem, requestedQuantity: number): boolean {
  if (requestedQuantity <= 0) {
    throw new Error('Requested quantity must be positive');
  }
  const available = item.stock - item.reserved;
  return available >= requestedQuantity;
}

export function reserveStock(item: InventoryItem, quantity: number): InventoryItem {
  if (!checkStockAvailability(item, quantity)) {
    throw new Error('Insufficient stock available for reservation');
  }
  return {
    ...item,
    reserved: item.reserved + quantity
  };
}

export function releaseStock(item: InventoryItem, quantity: number): InventoryItem {
  if (quantity <= 0) {
    throw new Error('Quantity to release must be positive');
  }
  if (item.reserved < quantity) {
    throw new Error('Cannot release more than currently reserved');
  }
  return {
    ...item,
    reserved: item.reserved - quantity
  };
}

export function restockItem(item: InventoryItem, quantity: number): InventoryItem {
  if (quantity <= 0) {
    throw new Error('Restock quantity must be positive');
  }
  return {
    ...item,
    stock: item.stock + quantity
  };
}

export function isLowStock(item: InventoryItem, threshold: number): boolean {
  if (threshold < 0) {
    throw new Error('Threshold cannot be negative');
  }
  const available = item.stock - item.reserved;
  return available <= threshold;
}
