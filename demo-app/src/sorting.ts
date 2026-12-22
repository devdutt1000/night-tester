import { Product } from './types.js';

export type SortField = 'price' | 'name' | 'weight';
export type SortOrder = 'asc' | 'desc';

export function sortProducts(
  products: ReadonlyArray<Product>,
  field: SortField,
  order: SortOrder
): ReadonlyArray<Product> {
  if (!products) {
    throw new Error('Products array required');
  }

  const cloned = [...products];
  cloned.sort((a, b) => {
    let cmp = 0;
    if (field === 'price') {
      cmp = a.price.amount - b.price.amount;
    } else if (field === 'name') {
      cmp = a.name.localeCompare(b.name);
    } else if (field === 'weight') {
      cmp = a.weightKg - b.weightKg;
    } else {
      throw new Error(`Unknown sort field: ${field}`);
    }

    return order === 'asc' ? cmp : -cmp;
  });

  return cloned;
}

export function validateSortParameters(field: string, order: string): boolean {
  const validFields = ['price', 'name', 'weight'];
  const validOrders = ['asc', 'desc'];
  return validFields.includes(field) && validOrders.includes(order);
}

export function getDefaultSortField(): SortField {
  return 'name';
}
