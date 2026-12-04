import { apiClient } from './client';
import type {
  PageResponse,
  ProductCreateRequest,
  ProductListParams,
  ProductResponse,
  ProductStatusUpdateRequest,
  ProductUpdateRequest,
} from '../types/api';

export const productsApi = {
  async list(params: ProductListParams = {}): Promise<PageResponse<ProductResponse>> {
    const cleanParams: Record<string, string | number | boolean> = {};
    if (params.search && params.search.trim().length > 0) {
      cleanParams.search = params.search.trim();
    }
    if (params.active !== undefined) {
      cleanParams.active = params.active;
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

    const { data } = await apiClient.get<PageResponse<ProductResponse>>('/products', {
      params: cleanParams,
    });
    return data;
  },

  async getById(id: number): Promise<ProductResponse> {
    const { data } = await apiClient.get<ProductResponse>(`/products/${id}`);
    return data;
  },

  async create(payload: ProductCreateRequest): Promise<ProductResponse> {
    const { data } = await apiClient.post<ProductResponse>('/products', payload);
    return data;
  },

  async update(id: number, payload: ProductUpdateRequest): Promise<ProductResponse> {
    const { data } = await apiClient.put<ProductResponse>(`/products/${id}`, payload);
    return data;
  },

  async updateStatus(
    id: number,
    payload: ProductStatusUpdateRequest,
  ): Promise<ProductResponse> {
    const { data } = await apiClient.patch<ProductResponse>(
      `/products/${id}/status`,
      payload,
    );
    return data;
  },
};
