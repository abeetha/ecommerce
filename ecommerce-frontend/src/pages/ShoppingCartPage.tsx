import { useEffect, useMemo } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  IconButton,
  LinearProgress,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import RefreshIcon from '@mui/icons-material/Refresh';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import { PurchaseSteps } from '../components/common/PurchaseSteps';
import { ProductArt } from '../components/products/ProductArt';
import { PageHeader } from '../components/common/PageHeader';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { StockLevelChip } from '../components/common/StatusChip';
import { useAuthoritativeProducts } from '../hooks/useProducts';
import { useCart } from '../state/CartContext';
import {
  calculateLineTotal,
  getCartItemStockIssue,
} from '../state/cartReducer';
import { useNotification } from '../state/NotificationContext';
import { formatCurrency } from '../utils/format';

export function ShoppingCartPage() {
  const {
    items,
    totalQuantity,
    subtotal,
    hasStockIssues,
    updateQuantity,
    removeItem,
    syncProducts,
    clearCart,
  } = useCart();
  const { notifyInfo, notifyWarning } = useNotification();

  const productIds = useMemo(() => items.map((item) => item.product.id), [items]);
  const { productMap, isFetching, error, refetchAll } =
    useAuthoritativeProducts(productIds);

  useEffect(() => {
    if (productMap.size > 0) {
      syncProducts(productMap);
    }
  }, [productMap, syncProducts]);

  const handleDecrement = (productId: number, currentQty: number) => {
    if (currentQty <= 1) {
      removeItem(productId);
      notifyInfo('Item removed from cart.');
      return;
    }
    updateQuantity(productId, currentQty - 1);
  };

  const handleIncrement = (
    productId: number,
    productName: string,
    currentQty: number,
    stockQuantity: number,
  ) => {
    if (currentQty >= stockQuantity) {
      notifyWarning(
        `Only ${stockQuantity} unit(s) available in stock for ${productName}.`,
      );
      return;
    }
    updateQuantity(productId, currentQty + 1);
  };

  return (
    <Box>
      <PageHeader
        title="Shopping Cart"
        subtitle="Review your items and quantities before checkout."
        actions={
          items.length > 0 ? (
            <>
              <Button
                variant="outlined"
                startIcon={<RefreshIcon />}
                onClick={() => void refetchAll()}
                disabled={isFetching}
              >
                {isFetching ? 'Syncing...' : 'Check prices & stock'}
              </Button>
              <Button
                variant="outlined"
                color="error"
                onClick={() => {
                  clearCart();
                  notifyInfo('Shopping cart cleared.');
                }}
              >
                Clear cart
              </Button>
            </>
          ) : undefined
        }
      />

      <PurchaseSteps step={0} />

      {error && (
        <ErrorAlert
          error={error}
          title="Could not verify live product prices"
          onRetry={() => void refetchAll()}
        />
      )}

      {items.length === 0 ? (
        <EmptyState
          icon={<ShoppingCartOutlinedIcon />}
          title="Your shopping cart is empty"
          description="Browse the catalogue and add a product to get started."
          action={
            <Button
              component={RouterLink}
              to="/catalogue"
              variant="contained"
              startIcon={<StorefrontOutlinedIcon />}
            >
              Browse Product Catalogue
            </Button>
          }
        />
      ) : (
        <Box className="purchase-grid">
          <Card>
            {isFetching && <LinearProgress />}
            {items.map(item => {
              const issue = getCartItemStockIssue(item);
              const lineTotal = calculateLineTotal(item.product.price, item.quantity);
              return (
                <article className="cart-item" key={item.product.id}>
                  <ProductArt name={item.product.name} />
                  <div className="cart-product">
                    <Typography fontWeight={600}>{item.product.name}</Typography>
                    <code>{item.product.sku}</code>
                    <StockLevelChip stockQuantity={item.product.stockQuantity} />
                  </div>
                  <div className="quantity-picker">
                    <IconButton size="small" aria-label={`Decrease quantity for ${item.product.name}`}
                      onClick={() => handleDecrement(item.product.id, item.quantity)}>
                      <RemoveIcon fontSize="small" />
                    </IconButton>
                    <Typography variant="body2" fontWeight={700} className="tabular-nums"
                      sx={{ minWidth: 32 }} data-testid={`cart-qty-${item.product.id}`}>
                      {item.quantity}
                    </Typography>
                    <IconButton size="small" aria-label={`Increase quantity for ${item.product.name}`}
                      disabled={!item.product.active || item.quantity >= item.product.stockQuantity}
                      onClick={() => handleIncrement(item.product.id, item.product.name, item.quantity, item.product.stockQuantity)}>
                      <AddIcon fontSize="small" />
                    </IconButton>
                  </div>
                  <div className="cart-cost tabular-nums">
                    <strong>{formatCurrency(lineTotal)}</strong>
                    <small>{formatCurrency(item.product.price)} each</small>
                  </div>
                  <Tooltip title="Remove from cart">
                    <IconButton
                      color="default"
                      size="small"
                      aria-label={`Remove ${item.product.name} from cart`}
                      onClick={() => {
                        removeItem(item.product.id);
                        notifyInfo(`Removed "${item.product.name}" from cart.`);
                      }}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  {issue && (
                    <Alert severity="warning" action={
                      item.product.active && item.product.stockQuantity > 0 ? (
                        <Button size="small" color="inherit"
                          onClick={() => updateQuantity(item.product.id, item.product.stockQuantity)}>
                          Set to {item.product.stockQuantity}
                        </Button>
                      ) : (
                        <Button size="small" color="inherit" onClick={() => removeItem(item.product.id)}>Remove</Button>
                      )
                    }>
                      {issue}
                    </Alert>
                  )}
                </article>
              );
            })}
          </Card>

          {/* Order Summary Sidebar */}
          <Card sx={{ position: { lg: 'sticky' }, top: { lg: 88 } }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Cart summary
              </Typography>

              <Stack spacing={1.5}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">
                    Products
                  </Typography>
                  <Typography variant="body2" fontWeight={600} className="tabular-nums">
                    {items.length}
                  </Typography>
                </Stack>

                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">
                    Total units
                  </Typography>
                  <Typography variant="body2" fontWeight={600} className="tabular-nums">
                    {totalQuantity}
                  </Typography>
                </Stack>

                <Divider />

                <Stack direction="row" justifyContent="space-between" alignItems="baseline">
                  <Typography variant="subtitle1">Subtotal</Typography>
                  <Typography
                    variant="h5"
                    fontWeight={700}
                    className="tabular-nums"
                    data-testid="cart-subtotal"
                  >
                    {formatCurrency(subtotal)}
                  </Typography>
                </Stack>
              </Stack>

              {hasStockIssues && (
                <Alert severity="warning" sx={{ mt: 2 }}>
                  Resolve the stock or availability issue(s) highlighted in your cart before checkout.
                </Alert>
              )}

              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: 'block', mt: 2, mb: 2.5 }}
              >
                Prices and availability are checked again when you place your order.
              </Typography>

              <Stack spacing={1.25}>
                <Button
                  component={RouterLink}
                  to="/checkout"
                  variant="contained"
                  size="large"
                  fullWidth
                  endIcon={<ArrowForwardIcon />}
                  disabled={hasStockIssues}
                >
                  Proceed to Checkout
                </Button>
                <Button
                  component={RouterLink}
                  to="/catalogue"
                  variant="outlined"
                  fullWidth
                >
                  Continue Shopping
                </Button>
              </Stack>
            </CardContent>
          </Card>
        </Box>
      )}
    </Box>
  );
}
