import { WarehouseItem, PackingBox } from './warehouse-types.js';

export function splitItemsIntoMultipleBoxes(items: WarehouseItem[], box: PackingBox): WarehouseItem[][] {
  if (!items || !box) {
    throw new Error('Items and box required');
  }
  const boxes: WarehouseItem[][] = [];
  let currentBoxItems: WarehouseItem[] = [];
  let currentWeight = 0;

  for (const item of items) {
    let remainingQty = item.quantity;
    while (remainingQty > 0) {
      const unitWeight = item.weightKg;
      if (currentWeight + unitWeight > box.maxWeightKg) {
        if (currentBoxItems.length > 0) {
          boxes.push(currentBoxItems);
          currentBoxItems = [];
          currentWeight = 0;
        }
      }
      const qtyToAdd = Math.min(
        remainingQty,
        Math.floor((box.maxWeightKg - currentWeight) / (unitWeight === 0 ? 1 : unitWeight))
      );
      const effectiveQty = Math.max(1, qtyToAdd);

      currentBoxItems.push({
        ...item,
        quantity: effectiveQty
      });
      currentWeight += unitWeight * effectiveQty;
      remainingQty -= effectiveQty;
    }
  }

  if (currentBoxItems.length > 0) {
    boxes.push(currentBoxItems);
  }

  return boxes;
}

export function validateMultiBoxPacking(boxes: WarehouseItem[][], targetBox: PackingBox): boolean {
  if (!boxes || !targetBox) {
    throw new Error('Boxes and target box required');
  }
  for (const boxItems of boxes) {
    if (!validateBoxWeightCapacity(boxItems, targetBox)) {
      return false;
    }
  }
  return true;
}

function validateBoxWeightCapacity(items: WarehouseItem[], box: PackingBox): boolean {
  const totalWeight = items.reduce((sum, i) => sum + i.weightKg * i.quantity, 0);
  return totalWeight <= box.maxWeightKg;
}
