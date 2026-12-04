import { Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import AttachMoneyOutlinedIcon from '@mui/icons-material/AttachMoneyOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import { PageHeader } from '../components/common/PageHeader';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { LoadingState } from '../components/common/LoadingState';
import { OrderStatusChip } from '../components/common/StatusChip';
import { EmptyState } from '../components/common/EmptyState';
import { useDashboardMetrics } from '../hooks/useDashboard';
import { ORDER_STATUS_LIST } from '../types/api';
import { formatCurrency, formatDateTime, formatInteger } from '../utils/format';

export function DashboardPage() {
  const { data, isLoading, isFetching, error, refetch } = useDashboardMetrics();

  return (
    <Box>
      <PageHeader
        eyebrow="OPERATIONS OVERVIEW"
        title="Executive Dashboard"
        subtitle="Real-time inventory health, fulfilment pipeline breakdown, and revenue directly from the backend."
        actions={
          <>
            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={() => void refetch()}
              disabled={isFetching}
            >
              {isFetching ? 'Refreshing...' : 'Refresh'}
            </Button>
            <Button
              component={RouterLink}
              to="/catalogue"
              variant="contained"
              startIcon={<StorefrontOutlinedIcon />}
            >
              Open Catalogue
            </Button>
          </>
        }
      />

      {error && (
        <ErrorAlert
          error={error}
          title="Unable to load dashboard metrics"
          onRetry={() => void refetch()}
        />
      )}

      {isLoading ? (
        <LoadingState message="Fetching live dashboard metrics..." />
      ) : data ? (
        <Stack spacing={3}>
          {/* KPI Grid */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: 'repeat(2, 1fr)',
                lg: 'repeat(4, 1fr)',
              },
              gap: 2.5,
            }}
          >
            <Card>
              <CardContent sx={{ p: 2.5 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      TOTAL REVENUE
                    </Typography>
                    <Typography
                      variant="h4"
                      className="tabular-nums"
                      sx={{ mt: 0.75, fontSize: '1.75rem' }}
                    >
                      {formatCurrency(data.totalRevenue)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                      Non-cancelled order revenue
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      width: 42,
                      height: 42,
                      borderRadius: 2.5,
                      bgcolor: '#D1FAE5',
                      color: '#065F46',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <AttachMoneyOutlinedIcon />
                  </Box>
                </Stack>
              </CardContent>
            </Card>

            <Card>
              <CardContent sx={{ p: 2.5 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      TOTAL ORDERS
                    </Typography>
                    <Typography
                      variant="h4"
                      className="tabular-nums"
                      sx={{ mt: 0.75, fontSize: '1.75rem' }}
                    >
                      {formatInteger(data.totalOrders)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                      {formatInteger(data.pendingOrders)} pending review
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      width: 42,
                      height: 42,
                      borderRadius: 2.5,
                      bgcolor: '#EFF6FF',
                      color: '#1D4ED8',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <ReceiptLongOutlinedIcon />
                  </Box>
                </Stack>
              </CardContent>
            </Card>

            <Card>
              <CardContent sx={{ p: 2.5 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      CATALOG PRODUCTS
                    </Typography>
                    <Typography
                      variant="h4"
                      className="tabular-nums"
                      sx={{ mt: 0.75, fontSize: '1.75rem' }}
                    >
                      {formatInteger(data.totalProducts)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                      {formatInteger(data.activeProducts)} active ·{' '}
                      {formatInteger(data.totalProducts - data.activeProducts)} inactive
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      width: 42,
                      height: 42,
                      borderRadius: 2.5,
                      bgcolor: '#CCFBF1',
                      color: '#0F766E',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <Inventory2OutlinedIcon />
                  </Box>
                </Stack>
              </CardContent>
            </Card>

            <Card>
              <CardContent sx={{ p: 2.5 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      INVENTORY ALERTS
                    </Typography>
                    <Typography
                      variant="h4"
                      className="tabular-nums"
                      sx={{ mt: 0.75, fontSize: '1.75rem' }}
                    >
                      {formatInteger(data.lowStockProducts + data.outOfStockProducts)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                      {formatInteger(data.lowStockProducts)} low stock (≤10) ·{' '}
                      {formatInteger(data.outOfStockProducts)} out of stock
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      width: 42,
                      height: 42,
                      borderRadius: 2.5,
                      bgcolor: '#FEF3C7',
                      color: '#92400E',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <WarningAmberOutlinedIcon />
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Box>

          {/* Breakdown + Inventory Summary */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', lg: '5fr 7fr' },
              gap: 3,
              alignItems: 'start',
            }}
          >
            <Card>
              <CardContent sx={{ p: 3 }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 2.5 }}
                >
                  <Box>
                    <Typography variant="h6">Orders by Fulfilment Status</Typography>
                    <Typography variant="caption" color="text.secondary">
                      Live distribution across all order lifecycle states
                    </Typography>
                  </Box>
                  <Button
                    component={RouterLink}
                    to="/orders"
                    size="small"
                    endIcon={<ArrowForwardIcon />}
                  >
                    All Orders
                  </Button>
                </Stack>

                <Stack spacing={2}>
                  {ORDER_STATUS_LIST.map((status) => {
                    const count = data.ordersByStatus?.[status] ?? 0;
                    const percent =
                      data.totalOrders > 0 ? Math.round((count / data.totalOrders) * 100) : 0;

                    return (
                      <Box key={status}>
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                          sx={{ mb: 0.75 }}
                        >
                          <OrderStatusChip status={status} />
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Typography variant="body2" fontWeight={700} className="tabular-nums">
                              {formatInteger(count)}
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              className="tabular-nums"
                              sx={{ minWidth: 36, textAlign: 'right' }}
                            >
                              {percent}%
                            </Typography>
                          </Stack>
                        </Stack>
                        <LinearProgress
                          variant="determinate"
                          value={percent}
                          sx={{
                            height: 6,
                            borderRadius: 3,
                            bgcolor: '#F1F5F9',
                            '& .MuiLinearProgress-bar': {
                              borderRadius: 3,
                              bgcolor: status === 'CANCELLED' ? '#EF4444' : 'primary.main',
                            },
                          }}
                        />
                      </Box>
                    );
                  })}
                </Stack>
              </CardContent>
            </Card>

            {/* Recent Orders */}
            <Card>
              <CardContent sx={{ p: 0 }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ px: 3, py: 2.25, borderBottom: '1px solid #E2E8F0' }}
                >
                  <Box>
                    <Typography variant="h6">Recent Orders</Typography>
                    <Typography variant="caption" color="text.secondary">
                      Latest customer orders recorded in the platform
                    </Typography>
                  </Box>
                  <Chip
                    size="small"
                    label={`${data.recentOrders.length} shown`}
                    variant="outlined"
                  />
                </Stack>

                {data.recentOrders.length === 0 ? (
                  <Box sx={{ p: 3 }}>
                    <EmptyState
                      icon={<ReceiptLongOutlinedIcon />}
                      title="No orders yet"
                      description="Orders placed through the storefront checkout will appear here automatically."
                      action={
                        <Button
                          component={RouterLink}
                          to="/catalogue"
                          variant="contained"
                          size="small"
                        >
                          Browse Catalogue
                        </Button>
                      }
                    />
                  </Box>
                ) : (
                  <TableContainer component={Paper} elevation={0}>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Order #</TableCell>
                          <TableCell>Customer</TableCell>
                          <TableCell align="right">Items</TableCell>
                          <TableCell align="right">Total</TableCell>
                          <TableCell>Status</TableCell>
                          <TableCell>Created</TableCell>
                          <TableCell align="right">Action</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {data.recentOrders.map((order) => (
                          <TableRow key={order.id} hover>
                            <TableCell>
                              <Typography
                                variant="body2"
                                fontWeight={600}
                                sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}
                              >
                                {order.orderNumber}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2" fontWeight={500}>
                                {order.customerName}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {order.customerEmail}
                              </Typography>
                            </TableCell>
                            <TableCell align="right" className="tabular-nums">
                              {order.itemCount} ({order.totalQuantity})
                            </TableCell>
                            <TableCell align="right" className="tabular-nums">
                              <Typography variant="body2" fontWeight={600}>
                                {formatCurrency(order.totalAmount)}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <OrderStatusChip status={order.status} />
                            </TableCell>
                            <TableCell>
                              <Typography variant="caption" color="text.secondary">
                                {formatDateTime(order.createdAt)}
                              </Typography>
                            </TableCell>
                            <TableCell align="right">
                              <Button
                                component={RouterLink}
                                to={`/orders/${order.id}`}
                                size="small"
                              >
                                View
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </CardContent>
            </Card>
          </Box>
        </Stack>
      ) : null}
    </Box>
  );
}
