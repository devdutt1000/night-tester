export interface PromotionContext {
  cartSubtotal: number;
  items: CartItem[];
  customer: CustomerProfile;
  appliedPromotions: string[];
  couponCode?: string;
  timestamp: string;
}

export interface CartItem {
  productId: string;
  categoryId: string;
  quantity: number;
  unitPrice: number;
  attributes: Record<string, string>;
}

export interface CustomerProfile {
  customerId: string;
  tier: 'regular' | 'silver' | 'gold' | 'vip';
  orderCount: number;
  totalSpent: number;
  tags: string[];
}

export interface PromotionResult {
  promotionId: string;
  discountAmount: number;
  freeShipping: boolean;
  freeItemIds: string[];
  message: string;
}

export interface PromotionRule {
  id: string;
  name: string;
  priority: number;
  isExclusive: boolean;
  stackableWithCategories: string[];
}
