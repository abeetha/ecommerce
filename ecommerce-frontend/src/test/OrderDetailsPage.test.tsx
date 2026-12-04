import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ordersApi } from '../api/ordersApi';
import { OrderDetailsPage } from '../pages/OrderDetailsPage';
import type { OrderResponse } from '../types/api';
import { renderWithProviders } from './testUtils';

vi.mock('../api/ordersApi', () => ({
  ordersApi: {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    updateStatus: vi.fn(),
  },
}));

const mockedOrdersApi = vi.mocked(ordersApi);

const pendingOrder: OrderResponse = {
  id: 12,
  orderNumber: 'ORD-20261129-001012',
  customerId: 4,
  customerName: 'Marcus Chen',
  customerEmail: 'marcus.chen@example.com',
  customerPhone: '+1-555-0102',
  shippingAddress: '1200 Market Street, San Francisco, CA 94102',
  subtotal: 959.0,
  totalAmount: 959.0,
  status: 'PENDING',
  allowedNextStatuses: ['CONFIRMED', 'CANCELLED'],
  items: [
    {
      id: 77,
      productId: 2,
      productNameSnapshot: 'UltraSharp 27" 4K IPS Monitor',
      skuSnapshot: 'SKU-MONITOR-4K27',
      unitPriceSnapshot: 479.5,
      quantity: 2,
      lineTotal: 959.0,
    },
  ],
  createdAt: '2026-11-29T10:00:00Z',
  updatedAt: '2026-11-29T10:00:00Z',
};

describe('OrderDetailsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders order details and allows only backend-permitted status transitions', async () => {
    mockedOrdersApi.getById.mockResolvedValue(pendingOrder);
    mockedOrdersApi.updateStatus.mockResolvedValue({
      ...pendingOrder,
      status: 'CONFIRMED',
      allowedNextStatuses: ['PROCESSING', 'CANCELLED'],
    });

    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/orders/:id" element={<OrderDetailsPage />} />
      </Routes>,
      { initialEntries: ['/orders/12'] },
    );

    expect(await screen.findByText('ORD-20261129-001012')).toBeInTheDocument();
    expect(screen.getByText('Marcus Chen')).toBeInTheDocument();
    expect(screen.getByText('UltraSharp 27" 4K IPS Monitor')).toBeInTheDocument();
    expect(screen.getByText('SKU-MONITOR-4K27')).toBeInTheDocument();

    // Only CONFIRMED and CANCELLED are allowed from PENDING
    expect(screen.getByRole('button', { name: /Confirm Order/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Cancel Order/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Mark Delivered/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Confirm Order/i }));

    await waitFor(() => {
      expect(mockedOrdersApi.updateStatus).toHaveBeenCalledWith(12, {
        status: 'CONFIRMED',
      });
    });
  });

  it('requires confirmation dialog before cancelling an order', async () => {
    mockedOrdersApi.getById.mockResolvedValue(pendingOrder);
    mockedOrdersApi.updateStatus.mockResolvedValue({
      ...pendingOrder,
      status: 'CANCELLED',
      allowedNextStatuses: [],
    });

    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/orders/:id" element={<OrderDetailsPage />} />
      </Routes>,
      { initialEntries: ['/orders/12'] },
    );

    await user.click(await screen.findByRole('button', { name: /Cancel Order/i }));
    expect(
      await screen.findByText(/atomically restored in the product catalog/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Confirm Cancellation/i }));

    await waitFor(() => {
      expect(mockedOrdersApi.updateStatus).toHaveBeenCalledWith(12, {
        status: 'CANCELLED',
      });
    });
  });
});
