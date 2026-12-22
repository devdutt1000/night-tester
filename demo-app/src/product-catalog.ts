import { Product, Money, ID } from './types.js';

export function createProduct(
  id: ID,
  sku: string,
  name: string,
  description: string,
  price: Money,
  category: string,
  weightKg: number
): Product {
  if (!id || !sku || !name) {
    throw new Error('Product ID, SKU, and Name are required');
  }
  if (price.amount < 0) {
    throw new Error('Product price cannot be negative');
  }
  if (weightKg < 0) {
    throw new Error('Product weight cannot be negative');
  }

  return {
    id,
    sku: sku.toUpperCase(),
    name,
    description,
    price,
    category: category.toLowerCase(),
    weightKg
  };
}

export function filterProductsByCategory(products: ReadonlyArray<Product>, category: string): ReadonlyArray<Product> {
  if (!products) {
    throw new Error('Products array required');
  }
  const targetCategory = category.toLowerCase();
  return products.filter(p => p.category === targetCategory);
}

export function filterProductsByPriceRange(products: ReadonlyArray<Product>, min: number, max: number): ReadonlyArray<Product> {
  if (!products) {
    throw new Error('Products array required');
  }
  if (min < 0 || max < 0 || min > max) {
    throw new Error('Invalid price range');
  }
  return products.filter(p => p.price.amount >= min && p.price.amount <= max);
}

export function getProductSkuPrefix(sku: string): string {
  if (!sku || sku.length < 3) {
    throw new Error('Invalid SKU');
  }
  return sku.substring(0, 3).toUpperCase();
}
