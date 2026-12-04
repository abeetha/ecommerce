import { Chip, type ChipProps } from '@mui/material';
import type { OrderStatus } from '../../types/api';

const ORDER_STATUS_STYLES: Record<
  OrderStatus,
  { label: string; bg: string; color: string; border: string }
> = {
  PENDING: {
    label: 'Pending',
    bg: '#FEF3C7',
    color: '#92400E',
    border: '#FCD34D',
  },
  CONFIRMED: {
    label: 'Confirmed',
    bg: '#E0F2FE',
    color: '#075985',
    border: '#7DD3FC',
  },
  PROCESSING: {
    label: 'Processing',
    bg: '#E0E7FF',
    color: '#3730A3',
    border: '#A5B4FC',
  },
  SHIPPED: {
    label: 'Shipped',
    bg: '#CCFBF1',
    color: '#115E59',
    border: '#5EEAD4',
  },
  DELIVERED: {
    label: 'Delivered',
    bg: '#D1FAE5',
    color: '#065F46',
    border: '#6EE7B7',
  },
  CANCELLED: {
    label: 'Cancelled',
    bg: '#FEE2E2',
    color: '#991B1B',
    border: '#FCA5A5',
  },
};

export function OrderStatusChip({
  status,
  size = 'small',
}: {
  status: OrderStatus;
  size?: ChipProps['size'];
}) {
  const style = ORDER_STATUS_STYLES[status];
  return (
    <Chip
      size={size}
      label={style.label}
      sx={{
        bgcolor: style.bg,
        color: style.color,
        border: `1px solid ${style.border}`,
        fontWeight: 600,
      }}
    />
  );
}

export function ProductActiveChip({ active }: { active: boolean }) {
  return (
    <Chip
      size="small"
      label={active ? 'Active' : 'Inactive'}
      sx={
        active
          ? {
              bgcolor: '#D1FAE5',
              color: '#065F46',
              border: '1px solid #6EE7B7',
            }
          : {
              bgcolor: '#F1F5F9',
              color: '#475569',
              border: '1px solid #CBD5E1',
            }
      }
    />
  );
}

const LOW_STOCK_THRESHOLD = 10;

export function StockLevelChip({ stockQuantity }: { stockQuantity: number }) {
  if (stockQuantity <= 0) {
    return (
      <Chip
        size="small"
        label="Out of stock (0)"
        sx={{
          bgcolor: '#FEE2E2',
          color: '#991B1B',
          border: '1px solid #FCA5A5',
        }}
      />
    );
  }
  if (stockQuantity <= LOW_STOCK_THRESHOLD) {
    return (
      <Chip
        size="small"
        label={`Low stock (${stockQuantity})`}
        sx={{
          bgcolor: '#FEF3C7',
          color: '#92400E',
          border: '1px solid #FCD34D',
        }}
      />
    );
  }
  return (
    <Chip
      size="small"
      label={`In stock (${stockQuantity})`}
      sx={{
        bgcolor: '#D1FAE5',
        color: '#065F46',
        border: '1px solid #6EE7B7',
      }}
    />
  );
}
