import { describe, expect, it } from 'vitest';
import {
  calculateCartSubtotal,
  calculateCartTotalQuantity,
  calculateLineTotal,
  cartReducer,
  getCartItemStockIssue,
  initialCartState,
} from '../state/cartReducer';
import { makeProduct } from './testUtils';

describe('cartReducer and quantity/subtotal calculations', () => {
  it('adds items, increments existing products, and enforces available stock limit', () => {
    const laptop = makeProduct({ id: 1, price: 1299.99, stockQuantity: 3 });

    let state = cartReducer(initialCartState, {
      type: 'ADD_ITEM',
      product: laptop,
      quantity: 2,
    });
    expect(state.items).toHaveLength(1);
    expect(state.items[0].quantity).toBe(2);

    // Attempting to add 5 more clamps at stockQuantity = 3
    state = cartReducer(state, {
      type: 'ADD_ITEM',
      product: laptop,
      quantity: 5,
    });
    expect(state.items[0].quantity).toBe(3);
  });

  it('prevents adding inactive or out-of-stock products', () => {
    const inactive = makeProduct({ id: 2, active: false, stockQuantity: 10 });
    const outOfStock = makeProduct({ id: 3, active: true, stockQuantity: 0 });

    let state = cartReducer(initialCartState, { type: 'ADD_ITEM', product: inactive });
    state = cartReducer(state, { type: 'ADD_ITEM', product: outOfStock });

    expect(state.items).toHaveLength(0);
  });

  it('updates quantities, clamps to stock, and removes item when quantity drops to zero', () => {
    const mouse = makeProduct({ id: 4, price: 69.99, stockQuantity: 5 });
    let state = cartReducer(initialCartState, { type: 'ADD_ITEM', product: mouse, quantity: 2 });

    state = cartReducer(state, { type: 'UPDATE_QUANTITY', productId: 4, quantity: 9 });
    expect(state.items[0].quantity).toBe(5);

    state = cartReducer(state, { type: 'UPDATE_QUANTITY', productId: 4, quantity: 0 });
    expect(state.items).toHaveLength(0);
  });

  it('calculates cent-accurate line totals, total quantities, and subtotals', () => {
    const itemA = makeProduct({ id: 1, price: 19.99, stockQuantity: 10 });
    const itemB = makeProduct({ id: 2, price: 0.1, stockQuantity: 10 });

    expect(calculateLineTotal(19.99, 3)).toBe(59.97);

    const items = [
      { product: itemA, quantity: 3 },
      { product: itemB, quantity: 2 },
    ];
    expect(calculateCartTotalQuantity(items)).toBe(5);
    expect(calculateCartSubtotal(items)).toBe(60.17);
  });

  it('syncs authoritative backend prices and detects live stock shortages', () => {
    const stale = makeProduct({ id: 7, price: 100.0, stockQuantity: 5, active: true });
    let state = cartReducer(initialCartState, { type: 'ADD_ITEM', product: stale, quantity: 4 });

    const freshFromBackend = makeProduct({
      id: 7,
      price: 125.5,
      stockQuantity: 2,
      active: true,
      updatedAt: '2026-11-29T13:00:00Z',
    });

    state = cartReducer(state, {
      type: 'SYNC_PRODUCTS',
      products: new Map([[7, freshFromBackend]]),
    });

    expect(state.items[0].product.price).toBe(125.5);
    expect(calculateCartSubtotal(state.items)).toBe(502);
    expect(getCartItemStockIssue(state.items[0])).toContain('Only 2 unit(s) available');
  });
});
