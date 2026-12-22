export type ID = string;

export interface Money {
  readonly currency: string;
  readonly amount: number;
}

export interface Address {
  readonly street: string;
  readonly city: string;
  readonly state: string;
  readonly postalCode?: string;
  readonly zipCode?: string;
  readonly country: string;
}

export interface Product {
  readonly id: ID;
  readonly sku: string;
  readonly name: string;
  readonly description: string;
  readonly price: Money;
  readonly category: string;
  readonly weightKg: number;
}

export interface CartItem {
  readonly product: Product;
  readonly quantity: number;
}

export interface Cart {
  readonly id: ID;
  readonly userId: ID;
  readonly items: ReadonlyArray<CartItem>;
}

export interface OrderLineItem {
  readonly productId: ID;
  readonly sku: string;
  readonly name: string;
  readonly unitPrice: Money;
  readonly quantity: number;
  readonly total: Money;
}

export interface Order {
  readonly id: ID;
  readonly userId: ID;
  readonly items: ReadonlyArray<OrderLineItem>;
  readonly subtotal: Money;
  readonly discountTotal: Money;
  readonly taxTotal: Money;
  readonly shippingTotal: Money;
  readonly grandTotal: Money;
  readonly status: 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled';
  readonly createdAt: string;
  readonly shippingAddress: Address;
}

export interface Coupon {
  readonly code: string;
  readonly active: boolean;
  readonly discountPercent?: number;
  readonly discountAmount?: Money;
  readonly minOrderAmount?: Money;
}

export interface Review {
  readonly id: ID;
  readonly productId: ID;
  readonly userId: ID;
  readonly rating: number;
  readonly comment: string;
  readonly createdAt: string;
}

export interface User {
  readonly id: ID;
  readonly email: string;
  readonly name: string;
  readonly role?: 'customer' | 'admin' | 'guest';
}

export interface GiftCard {
  readonly code: string;
  readonly balance: Money;
  readonly active?: boolean;
}

export interface InventoryItem {
  readonly productId: ID;
  readonly stockQuantity: number;
  readonly warehouseLocation?: string;
}

export interface Invoice {
  readonly id: ID;
  readonly orderId: ID;
  readonly itemsSummary?: string;
  readonly total: Money;
  readonly issuedAt?: string;
}

export interface LoyaltyAccount {
  readonly userId: ID;
  readonly points: number;
  readonly tier?: 'bronze' | 'silver' | 'gold' | 'platinum';
}

export interface PageResult<T> {
  readonly items: ReadonlyArray<T>;
  readonly totalCount: number;
  readonly page: number;
  readonly pageSize: number;
  readonly totalPages: number;
}

export interface PasswordStrengthResult {
  readonly score: number;
  readonly valid: boolean;
  readonly feedback: ReadonlyArray<string>;
}

export interface PaymentDetails {
  readonly cardNumber: string;
  readonly expiryMonth: number;
  readonly expiryYear: number;
  readonly cvv: string;
  readonly cardholderName?: string;
}

export interface RatingSummary {
  readonly productId: ID;
  readonly averageRating: number;
  readonly totalReviews: number;
}

export interface ReturnRequest {
  readonly id: ID;
  readonly orderId: ID;
  readonly reason: string;
  readonly status: 'requested' | 'approved' | 'rejected' | 'completed';
}

export interface Wishlist {
  readonly id: ID;
  readonly userId: ID;
  readonly products: ReadonlyArray<Product>;
}

export interface SalesMetrics {
  readonly totalOrders: number;
  readonly totalRevenue: number;
  readonly averageOrderValue: number;
}

export interface CurrencyInfo {
  readonly code: string;
  readonly symbol: string;
  readonly name: string;
}
