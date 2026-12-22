import { Product } from './types.js';

export function searchProductsByKeyword(products: ReadonlyArray<Product>, keyword: string): ReadonlyArray<Product> {
  if (!products) {
    throw new Error('Products array required');
  }
  if (!keyword || keyword.trim() === '') {
    return [];
  }
  const term = keyword.toLowerCase().trim();
  return products.filter(p =>
    p.name.toLowerCase().includes(term) ||
    p.description.toLowerCase().includes(term) ||
    p.sku.toLowerCase().includes(term)
  );
}

export function rankSearchRelevance(product: Product, keyword: string): number {
  if (!keyword) return 0;
  const term = keyword.toLowerCase();
  let score = 0;
  if (product.name.toLowerCase().includes(term)) score += 10;
  if (product.sku.toLowerCase() === term) score += 20;
  if (product.description.toLowerCase().includes(term)) score += 5;
  return score;
}

export function sortSearchResultsByRelevance(products: ReadonlyArray<Product>, keyword: string): ReadonlyArray<Product> {
  const scored = products.map(p => ({ product: p, score: rankSearchRelevance(p, keyword) }));
  scored.sort((a, b) => b.score - a.score);
  return scored.map(s => s.product);
}

export function highlightSearchMatch(text: string, keyword: string): string {
  if (!keyword || !text.toLowerCase().includes(keyword.toLowerCase())) {
    return text;
  }
  const regex = new RegExp(`(${keyword})`, 'gi');
  return text.replace(regex, '[$1]');
}
