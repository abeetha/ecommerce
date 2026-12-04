import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { productsApi } from '../api/productsApi';
import { ShoppingCartPage } from '../pages/ShoppingCartPage';
import { makeProduct, renderWithProviders } from './testUtils';

vi.mock('../api/productsApi', () => ({
  productsApi: {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateStatus: vi.fn(),
  },
}));

const mockedProductsApi = vi.mocked(productsApi);

describe('ShoppingCartPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders empty cart state when there are no items', () => {
    renderWithProviders(<ShoppingCartPage />, { initialCartItems: [] });

    expect(screen.getByText(/Your shopping cart is empty/i)).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Browse Product Catalogue/i }),
    ).toBeInTheDocument();
  });

  it('updates quantities, recalculates subtotal from authoritative backend prices, and removes items', async () => {
    const initialKeyboard = makeProduct({
      id: 10,
      sku: 'SKU-KEYB-MECH75',
      name: 'Tactile Mechanical Keyboard',
      price: 120.0,
      stockQuantity: 3,
      active: true,
    });

    // Backend returns updated authoritative price ($129.00)
    const authoritativeKeyboard = {
      ...initialKeyboard,
      price: 129.0,
      updatedAt: '2026-11-29T12:30:00Z',
    };
    mockedProductsApi.getById.mockResolvedValue(authoritativeKeyboard);

    const user = userEvent.setup();
    renderWithProviders(<ShoppingCartPage />, {
      initialCartItems: [{ product: initialKeyboard, quantity: 2 }],
    });

    // Wait for authoritative backend price sync: 2 * 129.00 = $258.00
    await waitFor(() => {
      expect(screen.getByTestId('cart-subtotal')).toHaveTextContent('$258.00');
    });

    // Increment quantity to 3 (max stock): 3 * 129.00 = $387.00
    const incBtn = screen.getByRole('button', {
      name: /Increase quantity for Tactile Mechanical Keyboard/i,
    });
    await user.click(incBtn);

    expect(screen.getByTestId('cart-qty-10')).toHaveTextContent('3');
    expect(screen.getByTestId('cart-subtotal')).toHaveTextContent('$387.00');
    expect(incBtn).toBeDisabled();

    // Remove item returns to empty cart state
    const removeBtn = screen.getByRole('button', {
      name: /Remove Tactile Mechanical Keyboard from cart/i,
    });
    await user.click(removeBtn);

    expect(screen.getByText(/Your shopping cart is empty/i)).toBeInTheDocument();
  });
});
