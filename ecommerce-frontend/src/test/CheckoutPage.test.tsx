import { AxiosError, AxiosHeaders } from 'axios';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ordersApi } from '../api/ordersApi';
import { productsApi } from '../api/productsApi';
import { CheckoutPage } from '../pages/CheckoutPage';
import { makeProduct, renderWithProviders } from './testUtils';

vi.mock('../api/productsApi', () => ({
  productsApi: {
    getById: vi.fn(),
  },
}));

vi.mock('../api/ordersApi', () => ({
  ordersApi: {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    updateStatus: vi.fn(),
  },
}));

const mockedProductsApi = vi.mocked(productsApi);
const mockedOrdersApi = vi.mocked(ordersApi);

describe('CheckoutPage', () => {
  const monitor = makeProduct({
    id: 5,
    sku: 'SKU-MONITOR-4K27',
    name: 'UltraSharp 27" 4K Monitor',
    price: 479.5,
    stockQuantity: 10,
    active: true,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mockedProductsApi.getById.mockResolvedValue(monitor);
  });

  it('validates required customer fields and email format before submission', async () => {
    const user = userEvent.setup();
    renderWithProviders(<CheckoutPage />, {
      initialCartItems: [{ product: monitor, quantity: 2 }],
    });

    await user.click(screen.getByRole('button', { name: /Place Order/i }));

    expect(await screen.findByText('Customer name is required')).toBeInTheDocument();
    expect(screen.getByText('Customer email is required')).toBeInTheDocument();
    expect(screen.getByText('Customer phone is required')).toBeInTheDocument();
    expect(screen.getByText('Shipping address is required')).toBeInTheDocument();
    expect(mockedOrdersApi.create).not.toHaveBeenCalled();

    // Invalid email validation
    await user.type(screen.getByLabelText(/Email Address/i), 'invalid-email');
    await user.click(screen.getByRole('button', { name: /Place Order/i }));
    expect(
      await screen.findByText('Please provide a valid email address'),
    ).toBeInTheDocument();
    expect(mockedOrdersApi.create).not.toHaveBeenCalled();
  });

  it('submits exact OrderCreateRequest DTO and displays server-generated orderNumber on confirmation', async () => {
    mockedOrdersApi.create.mockResolvedValue({
      id: 42,
      orderNumber: 'ORD-20261129-001042',
      customerId: 7,
      customerName: 'Elena Vance',
      customerEmail: 'elena.vance@example.com',
      customerPhone: '+1-555-0101',
      shippingAddress: '742 Evergreen Terrace, Austin, TX 78701',
      subtotal: 959.0,
      totalAmount: 959.0,
      status: 'PENDING',
      allowedNextStatuses: ['CONFIRMED', 'CANCELLED'],
      items: [
        {
          id: 99,
          productId: 5,
          productNameSnapshot: 'UltraSharp 27" 4K Monitor',
          skuSnapshot: 'SKU-MONITOR-4K27',
          unitPriceSnapshot: 479.5,
          quantity: 2,
          lineTotal: 959.0,
        },
      ],
      createdAt: '2026-11-29T14:00:00Z',
      updatedAt: '2026-11-29T14:00:00Z',
    });

    const user = userEvent.setup();
    renderWithProviders(<CheckoutPage />, {
      initialCartItems: [{ product: monitor, quantity: 2 }],
    });

    await user.type(screen.getByLabelText(/Customer Name/i), 'Elena Vance');
    await user.type(screen.getByLabelText(/Email Address/i), 'elena.vance@example.com');
    await user.type(screen.getByLabelText(/Phone Number/i), '+1-555-0101');
    await user.type(
      screen.getByLabelText(/Shipping Address/i),
      '742 Evergreen Terrace, Austin, TX 78701',
    );

    await user.click(screen.getByRole('button', { name: /Place Order/i }));

    await waitFor(() => {
      expect(mockedOrdersApi.create).toHaveBeenCalledWith({
        customerName: 'Elena Vance',
        customerEmail: 'elena.vance@example.com',
        customerPhone: '+1-555-0101',
        shippingAddress: '742 Evergreen Terrace, Austin, TX 78701',
        items: [{ productId: 5, quantity: 2 }],
      });
    });

    expect(await screen.findByText(/Order Placed Successfully/i)).toBeInTheDocument();
    expect(screen.getByTestId('confirmed-order-number')).toHaveTextContent(
      'ORD-20261129-001042',
    );
    expect(screen.getByRole('link', { name: /View Order Details/i })).toHaveAttribute(
      'href',
      '/orders/42',
    );
  });

  it('surfaces backend INSUFFICIENT_STOCK conflict errors cleanly during checkout', async () => {
    const headers = new AxiosHeaders();
    mockedOrdersApi.create.mockRejectedValue(
      new AxiosError(
        'Conflict',
        'ERR_BAD_REQUEST',
        { headers },
        {},
        {
          status: 409,
          statusText: 'Conflict',
          headers,
          config: { headers },
          data: {
            timestamp: '2026-11-29T14:05:00Z',
            status: 409,
            error: 'Conflict',
            code: 'INSUFFICIENT_STOCK',
            message:
              "Insufficient stock for 'UltraSharp 27\" 4K Monitor' (SKU: SKU-MONITOR-4K27). Requested: 2, available: 1",
            path: '/api/v1/orders',
            fieldErrors: null,
          },
        },
      ),
    );

    const user = userEvent.setup();
    renderWithProviders(<CheckoutPage />, {
      initialCartItems: [{ product: monitor, quantity: 2 }],
    });

    await user.type(screen.getByLabelText(/Customer Name/i), 'Elena Vance');
    await user.type(screen.getByLabelText(/Email Address/i), 'elena.vance@example.com');
    await user.type(screen.getByLabelText(/Phone Number/i), '+1-555-0101');
    await user.type(
      screen.getByLabelText(/Shipping Address/i),
      '742 Evergreen Terrace, Austin, TX 78701',
    );

    await user.click(screen.getByRole('button', { name: /Place Order/i }));

    expect(
      await screen.findByText(/Order submission failed \(INSUFFICIENT_STOCK\)/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/Requested: 2, available: 1/i)).toBeInTheDocument();
  });
});
