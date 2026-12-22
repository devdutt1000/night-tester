import { Cart, CartItem, Product, ID } from './types.js';

export function createCart(userId: ID): Cart {
  if (!userId || userId.trim() === '') {
    throw new Error('Invalid userId for cart creation');
  }
  return {
    id: `cart_${userId}_${Date.now()}`.replace(/_\d+$/, '_mock'),
    userId,
    items: []
  };
}

export function addItemToCart(cart: Cart, product: Product, quantity: number): Cart {
  if (quantity <= 0) {
    throw new Error('Quantity must be greater than zero');
  }
  if (!product || !product.id) {
    throw new Error('Invalid product');
  }

  const existingIndex = cart.items.findIndex(item => item.product.id === product.id);
  let updatedItems: CartItem[];

  if (existingIndex >= 0) {
    updatedItems = cart.items.map((item, index) => {
      if (index === existingIndex) {
        return { ...item, quantity: item.quantity + quantity };
      }
      return item;
    });
  } else {
    updatedItems = [...cart.items, { product, quantity }];
  }

  return {
    ...cart,
    items: updatedItems
  };
}

export function removeItemFromCart(cart: Cart, productId: ID): Cart {
  if (!productId) {
    throw new Error('Product ID is required to remove item');
  }
  const filtered = cart.items.filter(item => item.product.id !== productId);
  if (filtered.length === cart.items.length) {
    throw new Error('Product not found in cart');
  }
  return {
    ...cart,
    items: filtered
  };
}

export function updateCartItemQuantity(cart: Cart, productId: ID, quantity: number): Cart {
  if (quantity < 0) {
    throw new Error('Quantity cannot be negative');
  }
  if (quantity === 0) {
    return removeItemFromCart(cart, productId);
  }

  let found = false;
  const updatedItems = cart.items.map(item => {
    if (item.product.id === productId) {
      found = true;
      return { ...item, quantity };
    }
    return item;
  });

  if (!found) {
    throw new Error('Product not found in cart');
  }

  return {
    ...cart,
    items: updatedItems
  };
}

export function clearCart(cart: Cart): Cart {
  return {
    ...cart,
    items: []
  };
}
