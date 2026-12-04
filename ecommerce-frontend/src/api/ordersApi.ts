import { apiClient } from './client';
import type {
  OrderCreateRequest,
  OrderListParams,
  OrderResponse,
  OrderStatusUpdateRequest,
  OrderSummaryResponse,
  PageResponse,
} from '../types/api';

export const ordersApi = {
  async list(params: OrderListParams = {}): Promise<PageResponse<OrderSummaryResponse>> {
    const cleanParams: Record<string, string | number> = {};
    if (params.search && params.search.trim().length > 0) {
      cleanParams.search = params.search.trim();
    }
    if (params.status) {
      cleanParams.status = params.status;
    }
    if (params.page !== undefined) {
      cleanParams.page = params.page;
    }
    if (params.size !== undefined) {
      cleanParams.size = params.size;
    }
    if (params.sortBy) {
      cleanParams.sortBy = params.sortBy;
    }
    if (params.sortDir) {
      cleanParams.sortDir = params.sortDir;
    }

    const { data } = await apiClient.get<PageResponse<OrderSummaryResponse>>('/orders', {
      params: cleanParams,
    });
    return data;
  },

  async getById(id: number): Promise<OrderResponse> {
    const { data } = await apiClient.get<OrderResponse>(`/orders/${id}`);
    return data;
  },

  async create(payload: OrderCreateRequest): Promise<OrderResponse> {
    const { data } = await apiClient.post<OrderResponse>('/orders', payload);
    return data;
  },

  async updateStatus(
    id: number,
    payload: OrderStatusUpdateRequest,
  ): Promise<OrderResponse> {
    const { data } = await apiClient.patch<OrderResponse>(
      `/orders/${id}/status`,
      payload,
    );
    return data;
  },
};
