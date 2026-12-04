import type { ReactElement } from 'react';
import { render, type RenderOptions } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { MemoryRouter } from 'react-router-dom';
import { CartProvider } from '../state/CartContext';
import type { CartItem } from '../state/cartReducer';
import { NotificationProvider } from '../state/NotificationContext';
import { appTheme } from '../theme/theme';
import type { ProductResponse } from '../types/api';

export function makeProduct(overrides: Partial<ProductResponse> = {}): ProductResponse {
  return {
    id: 1,
    sku: 'SKU-LAPTOP-PRO15',
    name: 'ProBook 15 Ultrabook',
    description: 'Enterprise workstation laptop',
    price: 1299.99,
    stockQuantity: 10,
    active: true,
    createdAt: '2026-11-29T10:00:00Z',
    updatedAt: '2026-11-29T10:00:00Z',
    ...overrides,
  };
}

interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  initialEntries?: string[];
  initialCartItems?: CartItem[];
}

export function renderWithProviders(
  ui: ReactElement,
  {
    initialEntries = ['/'],
    initialCartItems,
    ...renderOptions
  }: CustomRenderOptions = {},
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <ThemeProvider theme={appTheme}>
          <CssBaseline />
          <NotificationProvider>
            <CartProvider initialItems={initialCartItems}>
              <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>
            </CartProvider>
          </NotificationProvider>
        </ThemeProvider>
      </QueryClientProvider>
    );
  }

  return {
    queryClient,
    ...render(ui, { wrapper: Wrapper, ...renderOptions }),
  };
}
