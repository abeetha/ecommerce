import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react';
import type { ProductResponse } from '../types/api';
import {
  calculateCartSubtotal,
  calculateCartTotalQuantity,
  cartReducer,
  getCartItemStockIssue,
  initialCartState,
  type CartItem,
} from './cartReducer';

export interface AddToCartResult {
  added: boolean;
  clampedToStock: boolean;
  reason?: string;
}

export interface CartContextValue {
  items: CartItem[];
  totalQuantity: number;
  subtotal: number;
  hasStockIssues: boolean;
  addItem: (product: ProductResponse, quantity?: number) => AddToCartResult;
  updateQuantity: (productId: number, quantity: number) => void;
  removeItem: (productId: number) => void;
  syncProducts: (products: Map<number, ProductResponse>) => void;
  clearCart: () => void;
  getItemQuantity: (productId: number) => number;
}

const CartContext = createContext<CartContextValue | null>(null);

interface CartProviderProps {
  children: ReactNode;
  initialItems?: CartItem[];
}

export function CartProvider({ children, initialItems }: CartProviderProps) {
  const [state, dispatch] = useReducer(
    cartReducer,
    initialItems ? { items: initialItems } : initialCartState,
  );

  const addItem = useCallback(
    (product: ProductResponse, quantity = 1): AddToCartResult => {
      if (!product.active) {
        return {
          added: false,
          clampedToStock: false,
          reason: `${product.name} is inactive and cannot be added to the cart.`,
        };
      }
      if (product.stockQuantity <= 0) {
        return {
          added: false,
          clampedToStock: false,
          reason: `${product.name} is currently out of stock.`,
        };
      }

      const existing = state.items.find((item) => item.product.id === product.id);
      const currentQty = existing?.quantity ?? 0;

      if (currentQty >= product.stockQuantity) {
        return {
          added: false,
          clampedToStock: true,
          reason: `Maximum available stock (${product.stockQuantity}) for ${product.name} is already in your cart.`,
        };
      }

      const safeDelta = Math.max(1, Math.floor(quantity));
      const clampedToStock = currentQty + safeDelta > product.stockQuantity;

      dispatch({ type: 'ADD_ITEM', product, quantity: safeDelta });
      return {
        added: true,
        clampedToStock,
        reason: clampedToStock
          ? `Adjusted quantity to maximum available stock (${product.stockQuantity}).`
          : undefined,
      };
    },
    [state.items],
  );

  const updateQuantity = useCallback((productId: number, quantity: number) => {
    dispatch({ type: 'UPDATE_QUANTITY', productId, quantity });
  }, []);

  const removeItem = useCallback((productId: number) => {
    dispatch({ type: 'REMOVE_ITEM', productId });
  }, []);

  const syncProducts = useCallback((products: Map<number, ProductResponse>) => {
    dispatch({ type: 'SYNC_PRODUCTS', products });
  }, []);

  const clearCart = useCallback(() => {
    dispatch({ type: 'CLEAR_CART' });
  }, []);

  const getItemQuantity = useCallback(
    (productId: number) =>
      state.items.find((item) => item.product.id === productId)?.quantity ?? 0,
    [state.items],
  );

  const value = useMemo<CartContextValue>(() => {
    const totalQuantity = calculateCartTotalQuantity(state.items);
    const subtotal = calculateCartSubtotal(state.items);
    const hasStockIssues = state.items.some(
      (item) => getCartItemStockIssue(item) !== null,
    );

    return {
      items: state.items,
      totalQuantity,
      subtotal,
      hasStockIssues,
      addItem,
      updateQuantity,
      removeItem,
      syncProducts,
      clearCart,
      getItemQuantity,
    };
  }, [
    state.items,
    addItem,
    updateQuantity,
    removeItem,
    syncProducts,
    clearCart,
    getItemQuantity,
  ]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
