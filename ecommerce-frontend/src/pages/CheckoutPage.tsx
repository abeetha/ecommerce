import { useEffect, useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  LinearProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import { parseApiError } from '../api/client';
import { PageHeader } from '../components/common/PageHeader';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { OrderStatusChip } from '../components/common/StatusChip';
import { useCreateOrder } from '../hooks/useOrders';
import { useAuthoritativeProducts } from '../hooks/useProducts';
import { useCart } from '../state/CartContext';
import {
  calculateLineTotal,
  getCartItemStockIssue,
} from '../state/cartReducer';
import { useNotification } from '../state/NotificationContext';
import type { OrderResponse } from '../types/api';
import { formatCurrency, formatDateTime } from '../utils/format';
import {
  checkoutFormSchema,
  type CheckoutFormValues,
} from '../validation/checkoutSchema';

export function CheckoutPage() {
  const [confirmedOrder, setConfirmedOrder] = useState<OrderResponse | null>(null);
  const { items, subtotal, hasStockIssues, syncProducts, clearCart } = useCart();
  const { notifySuccess } = useNotification();
  const createOrderMutation = useCreateOrder();

  const productIds = useMemo(
    () => (confirmedOrder ? [] : items.map((item) => item.product.id)),
    [confirmedOrder, items],
  );
  const { productMap, isFetching } = useAuthoritativeProducts(productIds);

  useEffect(() => {
    if (productMap.size > 0) {
      syncProducts(productMap);
    }
  }, [productMap, syncProducts]);

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      customerName: '',
      customerEmail: '',
      customerPhone: '',
      shippingAddress: '',
    },
  });

  const onSubmit = async (values: CheckoutFormValues) => {
    try {
      const created = await createOrderMutation.mutateAsync({
        customerName: values.customerName.trim(),
        customerEmail: values.customerEmail.trim(),
        customerPhone: values.customerPhone.trim(),
        shippingAddress: values.shippingAddress.trim(),
        items: items.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
        })),
      });

      setConfirmedOrder(created);
      clearCart();
      notifySuccess(`Order ${created.orderNumber} submitted successfully.`);
    } catch (err) {
      const parsed = parseApiError(err);
      if (parsed.fieldErrors) {
        const knownFields: Array<keyof CheckoutFormValues> = [
          'customerName',
          'customerEmail',
          'customerPhone',
          'shippingAddress',
        ];
        for (const [field, message] of Object.entries(parsed.fieldErrors)) {
          if (knownFields.includes(field as keyof CheckoutFormValues)) {
            setError(field as keyof CheckoutFormValues, {
              type: 'server',
              message,
            });
          }
        }
      }
    }
  };

  if (confirmedOrder) {
    return (
      <Box>
        <PageHeader
          eyebrow="ORDER CONFIRMATION"
          title="Order Placed Successfully"
          subtitle="Inventory has been reserved and authoritative price snapshots have been recorded."
        />

        <Card sx={{ maxWidth: 920 }}>
          <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              alignItems={{ xs: 'flex-start', sm: 'center' }}
              justifyContent="space-between"
              sx={{
                p: 2.5,
                borderRadius: 2,
                bgcolor: '#ECFDF5',
                border: '1px solid #A7F3D0',
                mb: 3,
              }}
            >
              <Stack direction="row" spacing={1.75} alignItems="center">
                <CheckCircleOutlineIcon sx={{ fontSize: 36, color: '#059669' }} />
                <Box>
                  <Typography variant="caption" sx={{ color: '#065F46', fontWeight: 700 }}>
                    SERVER-GENERATED ORDER NUMBER
                  </Typography>
                  <Typography
                    variant="h5"
                    data-testid="confirmed-order-number"
                    sx={{ fontFamily: 'monospace', color: '#064E3B', fontWeight: 800 }}
                  >
                    {confirmedOrder.orderNumber}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Created {formatDateTime(confirmedOrder.createdAt)}
                  </Typography>
                </Box>
              </Stack>
              <OrderStatusChip status={confirmedOrder.status} size="medium" />
            </Stack>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                gap: 2.5,
                mb: 3,
              }}
            >
              <Paper variant="outlined" sx={{ p: 2 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  CUSTOMER
                </Typography>
                <Typography variant="subtitle1" sx={{ mt: 0.5 }}>
                  {confirmedOrder.customerName}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {confirmedOrder.customerEmail}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {confirmedOrder.customerPhone}
                </Typography>
              </Paper>

              <Paper variant="outlined" sx={{ p: 2 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  SHIPPING ADDRESS
                </Typography>
                <Typography variant="body2" sx={{ mt: 0.75, whiteSpace: 'pre-line' }}>
                  {confirmedOrder.shippingAddress}
                </Typography>
              </Paper>
            </Box>

            <Typography variant="subtitle1" sx={{ mb: 1.5 }}>
              Confirmed Line Items
            </Typography>
            <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Product</TableCell>
                    <TableCell>SKU</TableCell>
                    <TableCell align="right">Unit Price</TableCell>
                    <TableCell align="right">Qty</TableCell>
                    <TableCell align="right">Line Total</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {confirmedOrder.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>{item.productNameSnapshot}</TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                        {item.skuSnapshot}
                      </TableCell>
                      <TableCell align="right" className="tabular-nums">
                        {formatCurrency(item.unitPriceSnapshot)}
                      </TableCell>
                      <TableCell align="right" className="tabular-nums">
                        {item.quantity}
                      </TableCell>
                      <TableCell align="right" className="tabular-nums">
                        <Typography variant="body2" fontWeight={600}>
                          {formatCurrency(item.lineTotal)}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <Stack
              direction="row"
              justifyContent="flex-end"
              spacing={4}
              sx={{ mb: 3 }}
            >
              <Box textAlign="right">
                <Typography variant="caption" color="text.secondary">
                  Subtotal
                </Typography>
                <Typography variant="body1" fontWeight={600} className="tabular-nums">
                  {formatCurrency(confirmedOrder.subtotal)}
                </Typography>
              </Box>
              <Box textAlign="right">
                <Typography variant="caption" color="text.secondary">
                  Order Total
                </Typography>
                <Typography variant="h5" fontWeight={700} className="tabular-nums">
                  {formatCurrency(confirmedOrder.totalAmount)}
                </Typography>
              </Box>
            </Stack>

            <Divider sx={{ mb: 2.5 }} />

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <Button
                component={RouterLink}
                to={`/orders/${confirmedOrder.id}`}
                variant="contained"
                startIcon={<ReceiptLongOutlinedIcon />}
              >
                View Order Details
              </Button>
              <Button component={RouterLink} to="/orders" variant="outlined">
                Order Management
              </Button>
              <Button component={RouterLink} to="/catalogue" variant="text">
                Continue Shopping
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    );
  }

  if (items.length === 0) {
    return (
      <Box>
        <PageHeader
          eyebrow="STOREFRONT"
          title="Checkout"
          subtitle="Complete customer contact and shipping details to submit a new order."
        />
        <EmptyState
          icon={<ShoppingCartOutlinedIcon />}
          title="No items ready for checkout"
          description="Add one or more active, in-stock products to your cart before checking out."
          action={
            <Button component={RouterLink} to="/catalogue" variant="contained">
              Browse Product Catalogue
            </Button>
          }
        />
      </Box>
    );
  }

  return (
    <Box>
      <PageHeader
        eyebrow="STOREFRONT"
        title="Checkout"
        subtitle="Provide customer and shipping details. Final pricing and inventory deduction happen atomically on the server."
        actions={
          <Button
            component={RouterLink}
            to="/cart"
            variant="outlined"
            startIcon={<ArrowBackIcon />}
          >
            Back to Cart
          </Button>
        }
      />

      {createOrderMutation.error && (
        <ErrorAlert
          error={createOrderMutation.error}
          title="Order submission failed"
        />
      )}

      {hasStockIssues && (
        <Alert
          severity="warning"
          sx={{ mb: 2.5 }}
          action={
            <Button component={RouterLink} to="/cart" color="inherit" size="small">
              Review Cart
            </Button>
          }
        >
          One or more items in your cart exceed current backend stock or are inactive. Please adjust quantities in your cart before submitting.
        </Alert>
      )}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '7fr 5fr' },
          gap: 3,
          alignItems: 'start',
        }}
      >
        {/* Checkout Form */}
        <Card>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 0.5 }}>
              Customer &amp; Shipping Information
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              All fields are validated before submission to POST /api/v1/orders.
            </Typography>

            <Box
              component="form"
              onSubmit={handleSubmit(onSubmit)}
              noValidate
            >
              <Stack spacing={2.5}>
                <Controller
                  name="customerName"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Customer Name"
                      placeholder="Elena Vance"
                      required
                      fullWidth
                      error={Boolean(errors.customerName)}
                      helperText={errors.customerName?.message}
                    />
                  )}
                />

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <Controller
                    name="customerEmail"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Email Address"
                        type="email"
                        placeholder="elena.vance@example.com"
                        required
                        fullWidth
                        error={Boolean(errors.customerEmail)}
                        helperText={errors.customerEmail?.message}
                      />
                    )}
                  />

                  <Controller
                    name="customerPhone"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Phone Number"
                        placeholder="+1-555-0101"
                        required
                        fullWidth
                        error={Boolean(errors.customerPhone)}
                        helperText={errors.customerPhone?.message}
                      />
                    )}
                  />
                </Stack>

                <Controller
                  name="shippingAddress"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Shipping Address"
                      placeholder="742 Evergreen Terrace, Suite 400, Austin, TX 78701"
                      multiline
                      rows={3}
                      required
                      fullWidth
                      error={Boolean(errors.shippingAddress)}
                      helperText={errors.shippingAddress?.message}
                    />
                  )}
                />

                <Alert
                  severity="info"
                  icon={<LockOutlinedIcon fontSize="small" />}
                  sx={{ bgcolor: '#F8FAFC', border: '1px solid #E2E8F0' }}
                >
                  Orders are created directly with status <strong>PENDING</strong> and
                  atomic stock reservation. No online payment gateway is required.
                </Alert>

                <Stack direction="row" justifyContent="flex-end" spacing={1.5}>
                  <Button
                    component={RouterLink}
                    to="/cart"
                    variant="outlined"
                    disabled={createOrderMutation.isPending}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    disabled={createOrderMutation.isPending || hasStockIssues}
                  >
                    {createOrderMutation.isPending
                      ? 'Submitting Order...'
                      : `Place Order · ${formatCurrency(subtotal)}`}
                  </Button>
                </Stack>
              </Stack>
            </Box>
          </CardContent>
        </Card>

        {/* Order Summary */}
        <Card sx={{ position: { lg: 'sticky' }, top: { lg: 88 } }}>
          {isFetching && <LinearProgress />}
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Order Summary
            </Typography>

            <Stack spacing={1.75} divider={<Divider />}>
              {items.map((item) => {
                const issue = getCartItemStockIssue(item);
                const lineTotal = calculateLineTotal(
                  item.product.price,
                  item.quantity,
                );
                return (
                  <Box key={item.product.id}>
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      spacing={2}
                      alignItems="flex-start"
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" fontWeight={600}>
                          {item.product.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {item.product.sku} · {item.quantity} ×{' '}
                          {formatCurrency(item.product.price)}
                        </Typography>
                        {issue && (
                          <Typography
                            variant="caption"
                            color="error"
                            display="block"
                            sx={{ mt: 0.25 }}
                          >
                            {issue}
                          </Typography>
                        )}
                      </Box>
                      <Typography
                        variant="body2"
                        fontWeight={700}
                        className="tabular-nums"
                        sx={{ flexShrink: 0 }}
                      >
                        {formatCurrency(lineTotal)}
                      </Typography>
                    </Stack>
                  </Box>
                );
              })}
            </Stack>

            <Divider sx={{ my: 2.5 }} />

            <Stack spacing={1}>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">
                  Subtotal
                </Typography>
                <Typography variant="body2" fontWeight={600} className="tabular-nums">
                  {formatCurrency(subtotal)}
                </Typography>
              </Stack>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="baseline"
                sx={{ pt: 1 }}
              >
                <Typography variant="subtitle1">Total</Typography>
                <Typography variant="h5" fontWeight={700} className="tabular-nums">
                  {formatCurrency(subtotal)}
                </Typography>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
}
