import { Chip, type ChipProps } from '@mui/material';
import type { OrderStatus } from '../../types/api';

const tones = {
  amber: { bg: '#FFF4DD', text: '#904F04', dot: '#E89418' },
  blue: { bg: '#EAF1FF', text: '#264EC4', dot: '#4169F4' },
  purple: { bg: '#F0EBFF', text: '#6641B8', dot: '#8C69E5' },
  cyan: { bg: '#E1F6FB', text: '#086D85', dot: '#10A9CA' },
  green: { bg: '#E1F7EF', text: '#097452', dot: '#12AD7B' },
  red: { bg: '#FFEDEF', text: '#B62C42', dot: '#EE5367' },
  slate: { bg: '#EDF1F6', text: '#4C5B71', dot: '#8490A0' },
};

export const orderStyles = {
  PENDING: { label: 'Pending', ...tones.amber },
  CONFIRMED: { label: 'Confirmed', ...tones.blue },
  PROCESSING: { label: 'Processing', ...tones.purple },
  SHIPPED: { label: 'Shipped', ...tones.cyan },
  DELIVERED: { label: 'Delivered', ...tones.green },
  CANCELLED: { label: 'Cancelled', ...tones.red },
} satisfies Record<OrderStatus, typeof tones.blue & { label: string }>;

function Indicator({ label, tone, size = 'small' }: {
  label: string;
  tone: typeof tones.blue;
  size?: ChipProps['size'];
}) {
  return (
    <Chip size={size} label={label} sx={{
      bgcolor: tone.bg, color: tone.text, fontSize: size === 'small' ? 12 : 13,
      borderRadius: 8, px: 0.25,
      '& .MuiChip-label': { display: 'flex', gap: 0.8, alignItems: 'center' },
      '& .MuiChip-label::before': {
        content: '""', width: 7, height: 7, borderRadius: '50%', bgcolor: tone.dot,
      },
    }} />
  );
}

export function OrderStatusChip({ status, size }: { status: OrderStatus; size?: ChipProps['size'] }) {
  return <Indicator tone={orderStyles[status]} label={orderStyles[status].label} size={size} />;
}

export function ProductActiveChip({ active }: { active: boolean }) {
  return <Indicator tone={active ? tones.green : tones.slate} label={active ? 'Active' : 'Inactive'} />;
}

export const LOW_STOCK_THRESHOLD = 10;

export function StockLevelChip({ stockQuantity }: { stockQuantity: number }) {
  if (stockQuantity <= 0) return <Indicator tone={tones.red} label="Out of stock (0)" />;
  const low = stockQuantity <= LOW_STOCK_THRESHOLD;
  return <Indicator tone={low ? tones.amber : tones.green}
    label={`${low ? 'Low stock' : 'In stock'} (${stockQuantity})`} />;
}
