import { Order } from './types.js';

export interface SalesMetrics {
  readonly totalRevenue: number;
  readonly totalOrders: number;
  readonly averageOrderValue: number;
}

export function calculateSalesMetrics(orders: ReadonlyArray<Order>): SalesMetrics {
  if (!orders) {
    throw new Error('Orders array required');
  }

  let totalRevenue = 0;
  const totalOrders = orders.length;

  for (const order of orders) {
    if (order.status !== 'cancelled') {
      totalRevenue += order.grandTotal.amount;
    }
  }

  const activeOrdersCount = orders.filter(o => o.status !== 'cancelled').length;
  const averageOrderValue = activeOrdersCount === 0 ? 0 : Math.round((totalRevenue / activeOrdersCount) * 100) / 100;

  return {
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    totalOrders,
    averageOrderValue
  };
}

export function calculateConversionRate(visitors: number, purchasers: number): number {
  if (visitors < 0 || purchasers < 0) {
    throw new Error('Counts cannot be negative');
  }
  if (visitors === 0) return 0;
  const rate = (purchasers / visitors) * 100;
  return Math.round(rate * 100) / 100;
}

export function getTopSellingCategory(categories: ReadonlyArray<{ category: string; count: number }>): string {
  if (!categories || categories.length === 0) {
    return 'None';
  }
  let topCategory = categories[0].category;
  let maxCount = categories[0].count;

  for (const item of categories) {
    if (item.count > maxCount) {
      maxCount = item.count;
      topCategory = item.category;
    }
  }

  return topCategory;
}

export function validateMetricsRange(startDate: string, endDate: string): boolean {
  if (!startDate || !endDate) return false;
  return startDate.localeCompare(endDate) <= 0;
}
