import { useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Paper,
  Stack,
  Step,
  StepLabel,
  Stepper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  useMediaQuery,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import { parseApiError } from '../api/client';
import { PageHeader } from '../components/common/PageHeader';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { LoadingState } from '../components/common/LoadingState';
import { OrderStatusChip, orderStyles } from '../components/common/StatusChip';
import { useOrderDetail, useUpdateOrderStatus } from '../hooks/useOrders';
import { useNotification } from '../state/NotificationContext';
import type { OrderStatus } from '../types/api';
import { formatCurrency, formatDateTime } from '../utils/format';

const FULFILMENT_STEPS: readonly OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
];

const TRANSITION_LABELS: Record<OrderStatus, string> = {
  PENDING: 'Mark Pending',
  CONFIRMED: 'Confirm Order',
  PROCESSING: 'Start Processing',
  SHIPPED: 'Mark Shipped',
  DELIVERED: 'Mark Delivered',
  CANCELLED: 'Cancel Order',
};

export function OrderDetailsPage() {
  const compact = useMediaQuery('(max-width: 700px)');
  const { id } = useParams<{ id: string }>();
  const parsedId = id ? Number.parseInt(id, 10) : NaN;
  const validId = Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null;

  const [pendingCancelConfirm, setPendingCancelConfirm] = useState(false);

  const { data: order, isLoading, error, refetch } = useOrderDetail(validId);
  const statusMutation = useUpdateOrderStatus();
  const { notifySuccess, notifyError } = useNotification();

  const executeStatusTransition = async (targetStatus: OrderStatus) => {
    if (!order) {
      return;
    }
    try {
      const updated = await statusMutation.mutateAsync({
        id: order.id,
        payload: { status: targetStatus },
      });
      setPendingCancelConfirm(false);
      notifySuccess(
        targetStatus === 'CANCELLED'
          ? `Order ${updated.orderNumber} cancelled and reserved stock restored.`
          : `Order ${updated.orderNumber} status updated to ${updated.status}.`,
      );
    } catch (err) {
      setPendingCancelConfirm(false);
      notifyError(parseApiError(err).message);
    }
  };

  if (validId === null) {
    return (
      <Box>
        <PageHeader
          title="Invalid Order ID"
          actions={
            <Button
              component={RouterLink}
              to="/orders"
              variant="outlined"
              startIcon={<ArrowBackIcon />}
            >
              Back to Orders
            </Button>
          }
        />
        <Alert severity="error">
          The requested order identifier &ldquo;{id}&rdquo; is not a valid numeric ID.
        </Alert>
      </Box>
    );
  }

  const activeStepIndex =
    order && order.status !== 'CANCELLED'
      ? FULFILMENT_STEPS.indexOf(order.status)
      : -1;

  return (
    <Box>
      <PageHeader
        title={order ? order.orderNumber : `Order #${validId}`}
        subtitle={
          order
            ? `Placed ${formatDateTime(order.createdAt)} · Last updated ${formatDateTime(order.updatedAt)}`
            : 'Loading order details…'
        }
        actions={
          <Button
            component={RouterLink}
            to="/orders"
            variant="outlined"
            startIcon={<ArrowBackIcon />}
          >
            Back to Orders
          </Button>
        }
      />

      {error && (
        <ErrorAlert
          error={error}
          title="Unable to load order details"
          onRetry={() => void refetch()}
        />
      )}

      {statusMutation.error && (
        <ErrorAlert
          error={statusMutation.error}
          title="Status transition rejected"
        />
      )}

      {isLoading ? (
        <LoadingState message="Loading order details..." />
      ) : order ? (
        <Stack spacing={3}>
          {/* Fulfilment State & Allowed Transitions */}
          <Card>
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
              <Stack
                direction={{ xs: 'column', lg: 'row' }}
                justifyContent="space-between"
                alignItems={{ xs: 'flex-start', lg: 'center' }}
                spacing={2}
                sx={{ mb: 3 }}
              >
                <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap alignItems="center">
                  <Typography variant="h6">Fulfilment Status</Typography>
                  <OrderStatusChip status={order.status} size="medium" />
                </Stack>

                <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap>
                  {order.allowedNextStatuses.length === 0 ? (
                    <Typography variant="caption" color="text.secondary">
                      This order is complete.
                    </Typography>
                  ) : (
                    order.allowedNextStatuses.map((nextStatus) => {
                      const isCancel = nextStatus === 'CANCELLED';
                      return (
                        <Button
                          key={nextStatus}
                          variant={isCancel ? 'outlined' : 'contained'}
                          color={isCancel ? 'error' : 'primary'}
                          startIcon={
                            isCancel ? <CancelOutlinedIcon /> : undefined
                          }
                          disabled={statusMutation.isPending}
                          onClick={() => {
                            if (isCancel) {
                              setPendingCancelConfirm(true);
                            } else {
                              void executeStatusTransition(nextStatus);
                            }
                          }}
                        >
                          {statusMutation.isPending
                            ? 'Updating...'
                            : TRANSITION_LABELS[nextStatus]}
                        </Button>
                      );
                    })
                  )}
                </Stack>
              </Stack>

              {order.status === 'CANCELLED' ? (
                <Alert severity="error" variant="outlined">
                  This order was cancelled. The reserved items are back in stock.
                </Alert>
              ) : (
                <Stepper
                  activeStep={activeStepIndex}
                  alternativeLabel={!compact}
                  orientation={compact ? 'vertical' : 'horizontal'}
                  sx={{ pt: 1 }}
                >
                  {FULFILMENT_STEPS.map((stepStatus) => (
                    <Step
                      key={stepStatus}
                      completed={
                        activeStepIndex > FULFILMENT_STEPS.indexOf(stepStatus) ||
                        order.status === 'DELIVERED'
                      }
                    >
                      <StepLabel>{orderStyles[stepStatus].label}</StepLabel>
                    </Step>
                  ))}
                </Stepper>
              )}
            </CardContent>
          </Card>

          {/* Customer & Shipping Details */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              gap: 3,
            }}
          >
            <Card>
              <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                  <PersonOutlineIcon color="primary" fontSize="small" />
                  <Typography variant="h6" sx={{ fontSize: '1rem' }}>
                    Customer Information
                  </Typography>
                </Stack>
                <Divider sx={{ mb: 2 }} />
                <Stack spacing={1}>
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Full Name
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {order.customerName}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Email
                    </Typography>
                    <Typography variant="body2">{order.customerEmail}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Phone
                    </Typography>
                    <Typography variant="body2">{order.customerPhone}</Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>

            <Card>
              <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                  <LocalShippingOutlinedIcon color="primary" fontSize="small" />
                  <Typography variant="h6" sx={{ fontSize: '1rem' }}>
                    Shipping Destination
                  </Typography>
                </Stack>
                <Divider sx={{ mb: 2 }} />
                <Typography variant="body2" sx={{ whiteSpace: 'pre-line', lineHeight: 1.6 }}>
                  {order.shippingAddress}
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: 'block', mt: 2 }}
                >
                  Customer Record ID: {order.customerId ?? 'Guest'}
                </Typography>
              </CardContent>
            </Card>
          </Box>

          {/* Line Items */}
          <Card>
            <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
              <Box sx={{ px: 3, py: 2.25, borderBottom: '1px solid #E2E8F0' }}>
                <Typography variant="h6">Order Line Items</Typography>
                <Typography variant="caption" color="text.secondary">
                  Products and prices at the time of purchase.
                </Typography>
              </Box>

              <TableContainer component={Paper} elevation={0}>
                <Table className="line-table" aria-label="Order items">
                  <TableHead>
                    <TableRow>
                      <TableCell>Product</TableCell>
                      <TableCell>SKU</TableCell>
                      <TableCell align="right">Unit price</TableCell>
                      <TableCell align="right">Quantity</TableCell>
                      <TableCell align="right">Line Total</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {order.items.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>
                            {item.productNameSnapshot}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography
                            variant="body2"
                            sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}
                          >
                            {item.skuSnapshot}
                          </Typography>
                        </TableCell>
                        <TableCell align="right" className="tabular-nums">
                          {formatCurrency(item.unitPriceSnapshot)}
                        </TableCell>
                        <TableCell align="right" className="tabular-nums">
                          {item.quantity}
                        </TableCell>
                        <TableCell align="right" className="tabular-nums">
                          <Typography variant="body2" fontWeight={700}>
                            {formatCurrency(item.lineTotal)}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              <Box
                sx={{
                  px: 3,
                  py: 2.5,
                  bgcolor: '#F8FAFC',
                  borderTop: '1px solid #E2E8F0',
                }}
              >
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  justifyContent="flex-end"
                  spacing={{ xs: 1.5, sm: 5 }}
                >
                  <Box textAlign={{ xs: 'left', sm: 'right' }}>
                    <Typography variant="caption" color="text.secondary">
                      Subtotal
                    </Typography>
                    <Typography variant="subtitle1" className="tabular-nums">
                      {formatCurrency(order.subtotal)}
                    </Typography>
                  </Box>
                  <Box textAlign={{ xs: 'left', sm: 'right' }}>
                    <Typography variant="caption" color="text.secondary">
                      Total Amount
                    </Typography>
                    <Typography variant="h5" fontWeight={700} className="tabular-nums">
                      {formatCurrency(order.totalAmount)}
                    </Typography>
                  </Box>
                </Stack>
              </Box>
            </CardContent>
          </Card>

          {/* Cancellation Confirmation Dialog */}
          <Dialog
            open={pendingCancelConfirm}
            onClose={statusMutation.isPending ? undefined : () => setPendingCancelConfirm(false)}
          >
            <DialogTitle sx={{ fontWeight: 700 }}>Cancel Order {order.orderNumber}?</DialogTitle>
            <DialogContent>
              <DialogContentText>
                Cancelling this order is permanent and cannot be undone. All reserved stock quantities for the{' '}
                {order.items.length} line item(s) will be atomically restored in the product catalog.
              </DialogContentText>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}>
              <Button
                onClick={() => setPendingCancelConfirm(false)}
                disabled={statusMutation.isPending}
              >
                Keep Order
              </Button>
              <Button
                variant="contained"
                color="error"
                disabled={statusMutation.isPending}
                onClick={() => void executeStatusTransition('CANCELLED')}
              >
                {statusMutation.isPending ? 'Cancelling...' : 'Confirm Cancellation'}
              </Button>
            </DialogActions>
          </Dialog>
        </Stack>
      ) : null}
    </Box>
  );
}
