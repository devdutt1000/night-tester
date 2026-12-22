import { ID, Product } from './types.js';

export interface Wishlist {
  readonly id: ID;
  readonly userId: ID;
  readonly productIds: ReadonlyArray<ID>;
}

export function createWishlist(id: ID, userId: ID): Wishlist {
  if (!id || !userId) {
    throw new Error('ID and User ID are required for wishlist');
  }
  return {
    id,
    userId,
    productIds: []
  };
}

export function addProductToWishlist(wishlist: Wishlist, productId: ID): Wishlist {
  if (!productId) {
    throw new Error('Product ID required');
  }
  if (wishlist.productIds.includes(productId)) {
    return wishlist; // already present
  }
  return {
    ...wishlist,
    productIds: [...wishlist.productIds, productId]
  };
}

export function removeProductFromWishlist(wishlist: Wishlist, productId: ID): Wishlist {
  if (!productId) {
    throw new Error('Product ID required');
  }
  const filtered = wishlist.productIds.filter(id => id !== productId);
  return {
    ...wishlist,
    productIds: filtered
  };
}

export function isProductInWishlist(wishlist: Wishlist, productId: ID): boolean {
  if (!wishlist || !wishlist.productIds) return false;
  return wishlist.productIds.includes(productId);
}
