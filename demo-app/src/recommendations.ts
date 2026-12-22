import { Product, ID } from './types.js';

export function recommendProducts(currentProduct: Product, catalog: ReadonlyArray<Product>, limit: number = 3): ReadonlyArray<Product> {
  if (!currentProduct || !catalog) {
    throw new Error('Current product and catalog required');
  }
  if (limit <= 0) {
    throw new Error('Limit must be positive');
  }

  const sameCategory = catalog.filter(p => p.id !== currentProduct.id && p.category === currentProduct.category);
  const otherCategory = catalog.filter(p => p.id !== currentProduct.id && p.category !== currentProduct.category);

  const combined = [...sameCategory, ...otherCategory];
  return combined.slice(0, limit);
}

export function scoreProductRecommendation(baseProduct: Product, candidate: Product): number {
  if (!baseProduct || !candidate) return 0;
  let score = 0;
  if (baseProduct.category === candidate.category) score += 50;
  const priceDiff = Math.abs(baseProduct.price.amount - candidate.price.amount);
  if (priceDiff < 20) score += 30;
  else if (priceDiff < 50) score += 15;
  return score;
}

export function sortRecommendationsByScore(baseProduct: Product, candidates: ReadonlyArray<Product>): ReadonlyArray<Product> {
  const scored = candidates.map(c => ({ product: c, score: scoreProductRecommendation(baseProduct, c) }));
  scored.sort((a, b) => b.score - a.score);
  return scored.map(s => s.product);
}

export function getBundleRecommendation(products: ReadonlyArray<Product>): ReadonlyArray<Product> {
  if (!products || products.length < 2) {
    return products;
  }
  return products.slice(0, 2);
}
