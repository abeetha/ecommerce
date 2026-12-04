import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { ordersApi } from '../api/ordersApi';
import type {
  OrderCreateRequest,
  OrderListParams,
  OrderStatusUpdateRequest,
} from '../types/api';
import { queryKeys } from './queryKeys';

export function useOrdersList(params: OrderListParams) {
  return useQuery({
    queryKey: queryKeys.orders.list(params),
    queryFn: () => ordersApi.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useOrderDetail(id: number | null) {
  return useQuery({
    queryKey: queryKeys.orders.detail(id ?? 0),
    queryFn: () => ordersApi.getById(id!),
    enabled: id !== null && Number.isInteger(id) && id > 0,
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: OrderCreateRequest) => ordersApi.create(payload),
    onSuccess: (created) => {
      queryClient.setQueryData(queryKeys.orders.detail(created.id), created);
      void queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
    },
  });
}

export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: OrderStatusUpdateRequest;
    }) => ordersApi.updateStatus(id, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.orders.detail(updated.id), updated);
      void queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
    },
  });
}
