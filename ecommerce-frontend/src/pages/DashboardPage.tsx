import { Link } from 'react-router-dom';
import { Button, Card, Typography } from '@mui/material';
import WalletIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import OrdersIcon from '@mui/icons-material/ReceiptLongOutlined';
import InventoryIcon from '@mui/icons-material/Inventory2Outlined';
import WarningIcon from '@mui/icons-material/WarningAmberOutlined';
import CheckIcon from '@mui/icons-material/CheckCircleOutline';
import OffIcon from '@mui/icons-material/RemoveCircleOutline';
import RefreshIcon from '@mui/icons-material/Refresh';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import StoreIcon from '@mui/icons-material/StorefrontOutlined';
import { PageHeader } from '../components/common/PageHeader';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { LoadingState } from '../components/common/LoadingState';
import { OrdersTable } from '../components/common/OrdersTable';
import { orderStyles, LOW_STOCK_THRESHOLD } from '../components/common/StatusChip';
import { EmptyState } from '../components/common/EmptyState';
import { useDashboardMetrics } from '../hooks/useDashboard';
import { ORDER_STATUS_LIST, type DashboardMetricsResponse } from '../types/api';
import { formatCurrency, formatDateTime, formatInteger } from '../utils/format';

function OrderBreakdown({ data }: { data: DashboardMetricsResponse }) {
  let end = 0;
  const entries = ORDER_STATUS_LIST.map(status => {
    const count = data.ordersByStatus[status] ?? 0;
    const percent = data.totalOrders ? count * 100 / data.totalOrders : 0;
    const start = end;
    end += percent;
    return { ...orderStyles[status], count, percent, start, end };
  });
  const stops = entries.filter(row => row.count).map(row => `${row.dot} ${row.start}% ${row.end}%`);
  return (
    <Card className="breakdown">
      <div className="panel-heading">
        <Typography variant="h6" component="h2">Order status</Typography>
        <Button size="small" component={Link} to="/orders" endIcon={<ArrowForwardIcon />}>All orders</Button>
      </div>
      <div className="distribution">
        <div aria-hidden="true" className="order-ring" style={{
          background: stops.length ? `conic-gradient(${stops.join(', ')})` : '#e8edf6',
        }}>
          <div><strong>{formatInteger(data.totalOrders)}</strong>{data.totalOrders === 1 ? 'Order' : 'Orders'}</div>
        </div>
        <ul className="order-legend">
          {entries.map(({ label, dot, count, percent }) => (
            <li key={label}>
              <i style={{ background: dot }} />{label}
              <b>{formatInteger(count)}</b><span>{Math.round(percent)}%</span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

function InventoryBreakdown({ data }: { data: DashboardMetricsResponse }) {
  const rows = [
    { label: 'In stock', hint: `Above ${LOW_STOCK_THRESHOLD} units`, icon: CheckIcon, tone: 'mint',
      count: data.activeProducts - data.lowStockProducts - data.outOfStockProducts },
    { label: 'Low stock', hint: `1–${LOW_STOCK_THRESHOLD} units`, icon: WarningIcon, tone: 'gold', count: data.lowStockProducts },
    { label: 'Out of stock', hint: '0 units', icon: OffIcon, tone: 'rose', count: data.outOfStockProducts },
  ];
  return (
    <Card className="breakdown">
      <div className="panel-heading">
        <Typography variant="h6" component="h2">Inventory health</Typography>
        <Button size="small" component={Link} to="/products/manage" endIcon={<ArrowForwardIcon />}>Products</Button>
      </div>
      <div className="inventory-body">
        <div className="stock-scale" aria-hidden="true">
          {rows.map(row => row.count > 0 && <i key={row.tone} className={row.tone} style={{ flex: row.count }} />)}
        </div>
        {rows.map(({ label, hint, icon: Icon, tone, count }) => (
          <div className="stock-row" key={tone}>
            <span className={`metric-icon ${tone}`}><Icon fontSize="small" /></span>
            <strong>{label}</strong><span>{hint}</span><b>{formatInteger(count)}</b>
          </div>
        ))}
      </div>
    </Card>
  );
}

function Overview({ data }: { data: DashboardMetricsResponse }) {
  const metrics = [
    { label: 'Total revenue', value: formatCurrency(data.totalRevenue), caption: 'Excludes cancelled orders', icon: WalletIcon, tone: 'revenue' },
    { label: 'Total orders', value: formatInteger(data.totalOrders), caption: `${formatInteger(data.pendingOrders)} pending review`, icon: OrdersIcon, tone: 'violet' },
    { label: 'Products', value: formatInteger(data.totalProducts), caption: `${formatInteger(data.activeProducts)} active · ${formatInteger(data.totalProducts - data.activeProducts)} inactive`, icon: InventoryIcon, tone: 'mint' },
    { label: 'Stock alerts', value: formatInteger(data.lowStockProducts + data.outOfStockProducts), caption: `${formatInteger(data.lowStockProducts)} low · ${formatInteger(data.outOfStockProducts)} out of stock`, icon: WarningIcon, tone: 'gold' },
  ];
  return (
    <div className="overview tabular-nums">
      <div className="metric-grid">
        {metrics.map(({ label, value, caption, icon: Icon, tone }) => (
          <Card key={tone} className={`metric ${tone}`}>
            <div>{label}<span className="metric-icon"><Icon fontSize="small" /></span></div>
            <strong className={value.length > 11 ? 'long-number' : undefined}>{value}</strong>
            <small>{caption}</small>
          </Card>
        ))}
      </div>
      <div className="panel-grid">
        <OrderBreakdown data={data} />
        <InventoryBreakdown data={data} />
      </div>
      <Card>
        <div className="panel-heading">
          <Typography variant="h6" component="h2">Recent orders</Typography>
          <Button size="small" component={Link} to="/orders" endIcon={<ArrowForwardIcon />}>View all</Button>
        </div>
        {data.recentOrders.length ? <OrdersTable orders={data.recentOrders} recent /> : (
          <EmptyState icon={<OrdersIcon />} title="No orders yet" description="New orders will appear here after checkout."
            action={<Button component={Link} to="/catalogue" variant="contained">Browse catalogue</Button>} />
        )}
      </Card>
    </div>
  );
}

export function DashboardPage() {
  const { data, dataUpdatedAt, isLoading, isFetching, error, refetch } = useDashboardMetrics();
  return (
    <>
      <PageHeader title="Dashboard"
        subtitle={dataUpdatedAt ? `Last updated ${formatDateTime(new Date(dataUpdatedAt).toISOString())}` : 'Sales, orders and inventory'}
        actions={<>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={() => void refetch()} disabled={isFetching}>
            {isFetching ? 'Refreshing…' : 'Refresh'}
          </Button>
          <Button component={Link} to="/catalogue" variant="contained" startIcon={<StoreIcon />}>Open catalogue</Button>
        </>}
      />
      {error && <ErrorAlert error={error} title="Unable to load dashboard metrics" onRetry={() => void refetch()} />}
      {isLoading ? <LoadingState message="Loading dashboard…" /> : data && <Overview data={data} />}
    </>
  );
}
