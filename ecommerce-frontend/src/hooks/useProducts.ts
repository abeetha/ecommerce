import { useMemo } from 'react';
import {
  keepPreviousData,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { productsApi } from '../api/productsApi';
import type {
  ProductCreateRequest,
  ProductListParams,
  ProductResponse,
  ProductStatusUpdateRequest,
  ProductUpdateRequest,
} from '../types/api';
import { queryKeys } from './queryKeys';

export function useProductsList(params: ProductListParams) {
  return useQuery({
    queryKey: queryKeys.products.list(params),
    queryFn: () => productsApi.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useProductDetail(id: number | null) {
  return useQuery({
    queryKey: queryKeys.products.detail(id ?? 0),
    queryFn: () => productsApi.getById(id!),
    enabled: id !== null && id > 0,
  });
}

/**
 * Fetches authoritative product records from GET /api/v1/products/{id} for a list of IDs
 * so cart and checkout always reflect current backend prices, stock quantities, and active flags.
 */
export function useAuthoritativeProducts(productIds: number[]) {
  const queries = useQueries({
    queries: productIds.map((id) => ({
      queryKey: queryKeys.products.detail(id),
      queryFn: () => productsApi.getById(id),
      staleTime: 10_000,
    })),
  });

  const dataSignature = queries
    .map((q, index) => `${productIds[index]}:${q.dataUpdatedAt}`)
    .join('|');

  const productMap = useMemo(() => {
    const map = new Map<number, ProductResponse>();
    queries.forEach((query, index) => {
      const id = productIds[index];
      if (query.data) {
        map.set(id, query.data);
      }
    });
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataSignature]);

  const isLoading = queries.some((q) => q.isLoading);
  const isFetching = queries.some((q) => q.isFetching);
  const firstError = queries.find((q) => q.error)?.error ?? null;

  return {
    productMap,
    isLoading,
    isFetching,
    error: firstError,
    refetchAll: () => Promise.all(queries.map((q) => q.refetch())),
  };
}

export function useCreateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ProductCreateRequest) => productsApi.create(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
    },
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: ProductUpdateRequest }) =>
      productsApi.update(id, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.products.detail(updated.id), updated);
      void queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
    },
  });
}

export function useUpdateProductStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: ProductStatusUpdateRequest;
    }) => productsApi.updateStatus(id, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.products.detail(updated.id), updated);
      void queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
    },
  });
}
