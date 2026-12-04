import { AxiosError, AxiosHeaders } from 'axios';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { productsApi } from '../api/productsApi';
import { ProductManagementPage } from '../pages/ProductManagementPage';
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

describe('ProductManagementPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists backend products, supports search, and toggles active status', async () => {
    const laptop = makeProduct({
      id: 1,
      sku: 'SKU-LAPTOP-PRO15',
      name: 'ProBook 15 Ultrabook',
      price: 1299.99,
      stockQuantity: 24,
      active: true,
    });
    const webcam = makeProduct({
      id: 2,
      sku: 'SKU-WEBCAM-4KHD',
      name: 'ProStream 4K Webcam',
      price: 149.0,
      stockQuantity: 0,
      active: true,
    });

    mockedProductsApi.list.mockResolvedValue({
      content: [laptop, webcam],
      page: 0,
      size: 10,
      totalElements: 2,
      totalPages: 1,
      first: true,
      last: true,
    });

    mockedProductsApi.updateStatus.mockResolvedValue({
      ...laptop,
      active: false,
    });

    const user = userEvent.setup();
    renderWithProviders(<ProductManagementPage />);

    expect(await screen.findByText('ProBook 15 Ultrabook')).toBeInTheDocument();
    expect(screen.getByText('SKU-LAPTOP-PRO15')).toBeInTheDocument();
    expect(screen.getByText('$1,299.99')).toBeInTheDocument();
    expect(screen.getByText('ProStream 4K Webcam')).toBeInTheDocument();
    expect(screen.getByText('Out of stock (0)')).toBeInTheDocument();

    // Search triggers backend query with search parameter
    const searchInput = screen.getByLabelText(/search products/i);
    await user.type(searchInput, 'ProBook');

    await waitFor(() => {
      expect(mockedProductsApi.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'ProBook', page: 0 }),
      );
    });

    // Toggle product status calls PATCH /api/v1/products/{id}/status
    const statusSwitch = screen.getByRole('switch', {
      name: /toggle active status for probook 15 ultrabook/i,
    });
    await user.click(statusSwitch);

    await waitFor(() => {
      expect(mockedProductsApi.updateStatus).toHaveBeenCalledWith(1, { active: false });
    });
  });

  it('displays structured API error alert when product listing fails', async () => {
    const headers = new AxiosHeaders();
    mockedProductsApi.list.mockRejectedValue(
      new AxiosError(
        'Internal server error',
        'ERR_BAD_RESPONSE',
        { headers },
        {},
        {
          status: 500,
          statusText: 'Internal Server Error',
          headers,
          config: { headers },
          data: {
            timestamp: '2026-11-29T12:00:00Z',
            status: 500,
            error: 'Internal Server Error',
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Database connection pool unavailable.',
            path: '/api/v1/products',
            fieldErrors: null,
          },
        },
      ),
    );

    renderWithProviders(<ProductManagementPage />);

    expect(
      await screen.findByText(/Unable to load products \(INTERNAL_SERVER_ERROR\)/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Database connection pool unavailable\./i),
    ).toBeInTheDocument();
  });
});
