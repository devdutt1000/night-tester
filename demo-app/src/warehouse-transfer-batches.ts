import { WarehouseItem } from './warehouse-types.js';

export function splitTransferBatchByWeight(items: WarehouseItem[], maxBatchWeightKg: number): WarehouseItem[][] {
  if (!items) {
    throw new Error('Items required');
  }
  if (maxBatchWeightKg <= 0) {
    throw new Error('Max batch weight must be positive');
  }

  const batches: WarehouseItem[][] = [];
  let currentBatch: WarehouseItem[] = [];
  let currentWeight = 0;

  for (const item of items) {
    let remainingQty = item.quantity;
    while (remainingQty > 0) {
      const unitWeight = item.weightKg;
      if (currentWeight + unitWeight > maxBatchWeightKg) {
        if (currentBatch.length > 0) {
          batches.push(currentBatch);
          currentBatch = [];
          currentWeight = 0;
        }
      }
      const qtyToAdd = Math.min(
        remainingQty,
        Math.floor((maxBatchWeightKg - currentWeight) / (unitWeight === 0 ? 1 : unitWeight))
      );
      const effectiveQty = Math.max(1, qtyToAdd);

      currentBatch.push({
        ...item,
        quantity: effectiveQty
      });
      currentWeight += unitWeight * effectiveQty;
      remainingQty -= effectiveQty;
    }
  }

  if (currentBatch.length > 0) {
    batches.push(currentBatch);
  }

  return batches;
}

export function validateTransferBatchIntegrity(batches: WarehouseItem[][], originalItems: WarehouseItem[]): boolean {
  if (!batches || !originalItems) {
    throw new Error('Batches and original items required');
  }
  const originalTotalUnits = originalItems.reduce((sum, i) => sum + i.quantity, 0);
  const batchTotalUnits = batches.reduce(
    (sum, batch) => sum + batch.reduce((bSum, i) => bSum + i.quantity, 0),
    0
  );
  return originalTotalUnits === batchTotalUnits;
}

export function estimateTransferBatchCost(batches: WarehouseItem[][]): number {
  if (!batches) {
    throw new Error('Batches required');
  }
  // Base cost $50 per batch shipment
  const cost = batches.length * 50.0;
  return Math.round(cost * 100) / 100;
}
