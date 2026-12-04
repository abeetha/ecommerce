import type { ProductResponse } from '../types/api';

export interface CartItem {
  product: ProductResponse;
  quantity: number;
}

export interface CartState {
  items: CartItem[];
}

export type CartAction =
  | { type: 'ADD_ITEM'; product: ProductResponse; quantity?: number }
  | { type: 'REMOVE_ITEM'; productId: number }
  | { type: 'UPDATE_QUANTITY'; productId: number; quantity: number }
  | { type: 'SYNC_PRODUCTS'; products: Map<number, ProductResponse> }
  | { type: 'CLEAR_CART' };

export const initialCartState: CartState = {
  items: [],
};

export function calculateLineTotal(unitPrice: number, quantity: number): number {
  const unitCents = Math.round(unitPrice * 100);
  return (unitCents * Math.max(0, quantity)) / 100;
}

export function calculateCartSubtotal(items: readonly CartItem[]): number {
  const totalCents = items.reduce(
    (acc, item) => acc + Math.round(item.product.price * 100) * item.quantity,
    0,
  );
  return totalCents / 100;
}

export function calculateCartTotalQuantity(items: readonly CartItem[]): number {
  return items.reduce((acc, item) => acc + item.quantity, 0);
}

export function getCartItemStockIssue(item: CartItem): string | null {
  if (!item.product.active) {
    return 'This product is currently inactive and cannot be ordered.';
  }
  if (item.product.stockQuantity <= 0) {
    return 'This product is currently out of stock.';
  }
  if (item.quantity > item.product.stockQuantity) {
    return `Only ${item.product.stockQuantity} unit(s) available in stock.`;
  }
  return null;
}

export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'ADD_ITEM': {
      const { product } = action;
      const requestedDelta = Math.max(1, Math.floor(action.quantity ?? 1));

      if (!product.active || product.stockQuantity <= 0) {
        return state;
      }

      const existingIndex = state.items.findIndex(
        (item) => item.product.id === product.id,
      );

      if (existingIndex === -1) {
        const clampedQty = Math.min(requestedDelta, product.stockQuantity);
        return {
          items: [...state.items, { product, quantity: clampedQty }],
        };
      }

      const existing = state.items[existingIndex];
      const nextQty = Math.min(
        existing.quantity + requestedDelta,
        product.stockQuantity,
      );

      const nextItems = [...state.items];
      nextItems[existingIndex] = {
        product,
        quantity: nextQty,
      };
      return { items: nextItems };
    }

    case 'UPDATE_QUANTITY': {
      const { productId, quantity } = action;
      const normalizedQty = Math.floor(quantity);

      if (normalizedQty <= 0) {
        return {
          items: state.items.filter((item) => item.product.id !== productId),
        };
      }

      return {
        items: state.items.map((item) => {
          if (item.product.id !== productId) {
            return item;
          }
          const maxAllowed = Math.max(item.product.stockQuantity, 0);
          if (maxAllowed === 0) {
            return item;
          }
          return {
            ...item,
            quantity: Math.min(normalizedQty, maxAllowed),
          };
        }),
      };
    }

    case 'REMOVE_ITEM': {
      return {
        items: state.items.filter((item) => item.product.id !== action.productId),
      };
    }

    case 'SYNC_PRODUCTS': {
      let changed = false;
      const updatedItems = state.items.map((item) => {
        const fresh = action.products.get(item.product.id);
        if (!fresh) {
          return item;
        }
        if (
          fresh.price !== item.product.price ||
          fresh.stockQuantity !== item.product.stockQuantity ||
          fresh.active !== item.product.active ||
          fresh.name !== item.product.name ||
          fresh.sku !== item.product.sku ||
          fresh.updatedAt !== item.product.updatedAt
        ) {
          changed = true;
          return { ...item, product: fresh };
        }
        return item;
      });
      return changed ? { items: updatedItems } : state;
    }

    case 'CLEAR_CART': {
      return state.items.length === 0 ? state : initialCartState;
    }

    default:
      return state;
  }
}
