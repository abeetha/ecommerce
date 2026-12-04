export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED';

export const ORDER_STATUS_LIST: readonly OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
] as const;

export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  code: string;
  message: string;
  path: string;
  fieldErrors: Record<string, string> | null;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface ProductResponse {
  id: number;
  sku: string;
  name: string;
  description: string | null;
  price: number;
  stockQuantity: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductCreateRequest {
  sku: string;
  name: string;
  description: string | null;
  price: number;
  stockQuantity: number;
  active?: boolean;
}

export interface ProductUpdateRequest {
  sku: string;
  name: string;
  description: string | null;
  price: number;
  stockQuantity: number;
  active?: boolean;
}

export interface ProductStatusUpdateRequest {
  active: boolean;
}

export type ProductSortField =
  | 'id'
  | 'sku'
  | 'name'
  | 'price'
  | 'stockQuantity'
  | 'active'
  | 'createdAt'
  | 'updatedAt';

export type SortDirection = 'asc' | 'desc';

export interface ProductListParams {
  search?: string;
  active?: boolean;
  page?: number;
  size?: number;
  sortBy?: ProductSortField;
  sortDir?: SortDirection;
}

export interface OrderItemRequest {
  productId: number;
  quantity: number;
}

export interface OrderCreateRequest {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  items: OrderItemRequest[];
}

export interface OrderItemResponse {
  id: number;
  productId: number;
  productNameSnapshot: string;
  skuSnapshot: string;
  unitPriceSnapshot: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderResponse {
  id: number;
  orderNumber: string;
  customerId: number | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  subtotal: number;
  totalAmount: number;
  status: OrderStatus;
  allowedNextStatuses: OrderStatus[];
  items: OrderItemResponse[];
  createdAt: string;
  updatedAt: string;
}

export interface OrderSummaryResponse {
  id: number;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  subtotal: number;
  totalAmount: number;
  status: OrderStatus;
  itemCount: number;
  totalQuantity: number;
  createdAt: string;
  updatedAt: string;
}

export interface OrderStatusUpdateRequest {
  status: OrderStatus;
}

export type OrderSortField =
  | 'id'
  | 'orderNumber'
  | 'customerName'
  | 'totalAmount'
  | 'status'
  | 'createdAt'
  | 'updatedAt';

export interface OrderListParams {
  search?: string;
  status?: OrderStatus;
  page?: number;
  size?: number;
  sortBy?: OrderSortField;
  sortDir?: SortDirection;
}

export interface DashboardMetricsResponse {
  totalProducts: number;
  activeProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  totalOrders: number;
  pendingOrders: number;
  totalRevenue: number;
  ordersByStatus: Record<OrderStatus, number>;
  recentOrders: OrderSummaryResponse[];
}
