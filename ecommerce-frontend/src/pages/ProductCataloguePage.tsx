import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  Divider,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  LinearProgress,
  MenuItem,
  Pagination,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import { PageHeader } from '../components/common/PageHeader';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { EmptyState } from '../components/common/EmptyState';
import { LoadingState } from '../components/common/LoadingState';
import { StockLevelChip } from '../components/common/StatusChip';
import { useProductsList } from '../hooks/useProducts';
import { useCart } from '../state/CartContext';
import { useNotification } from '../state/NotificationContext';
import type { ProductResponse, ProductSortField, SortDirection } from '../types/api';
import { formatCurrency } from '../utils/format';

type SortPreset = 'newest' | 'price_asc' | 'price_desc' | 'name_asc';

const SORT_PRESET_MAP: Record<SortPreset, { sortBy: ProductSortField; sortDir: SortDirection }> = {
  newest: { sortBy: 'createdAt', sortDir: 'desc' },
  price_asc: { sortBy: 'price', sortDir: 'asc' },
  price_desc: { sortBy: 'price', sortDir: 'desc' },
  name_asc: { sortBy: 'name', sortDir: 'asc' },
};

export function ProductCataloguePage() {
  const [search, setSearch] = useState('');
  const [sortPreset, setSortPreset] = useState<SortPreset>('newest');
  const [page, setPage] = useState(0);
  const pageSize = 9;

  const { addItem, getItemQuantity, totalQuantity, subtotal } = useCart();
  const { notifySuccess, notifyWarning } = useNotification();

  const sortConfig = SORT_PRESET_MAP[sortPreset];
  const { data, isLoading, isFetching, error, refetch } = useProductsList({
    search,
    active: true,
    page,
    size: pageSize,
    sortBy: sortConfig.sortBy,
    sortDir: sortConfig.sortDir,
  });

  const products = data?.content ?? [];
  const totalPages = data?.totalPages ?? 0;

  const handleAddToCart = (product: ProductResponse) => {
    const result = addItem(product, 1);
    if (!result.added) {
      notifyWarning(result.reason ?? `Cannot add ${product.name} to cart.`);
      return;
    }
    notifySuccess(`Added "${product.name}" to your cart.`);
  };

  return (
    <Box>
      <PageHeader
        eyebrow="STOREFRONT"
        title="Product Catalogue"
        subtitle="Browse active catalog inventory with live authoritative pricing and real-time stock checks."
        actions={
          <Button
            component={RouterLink}
            to="/cart"
            variant="contained"
            startIcon={<ShoppingCartOutlinedIcon />}
          >
            <span className="tabular-nums">
              View Cart ({totalQuantity})
              {totalQuantity > 0 ? ` · ${formatCurrency(subtotal)}` : ''}
            </span>
          </Button>
        }
      />

      {error && (
        <ErrorAlert
          error={error}
          title="Unable to load product catalogue"
          onRetry={() => void refetch()}
        />
      )}

      {/* Search & Sort Bar */}
      <Card sx={{ mb: 3, p: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            label="Search catalogue"
            placeholder="Find products by name, SKU, or description..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            sx={{ flexGrow: 1 }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
                endAdornment: search ? (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      aria-label="Clear catalogue search"
                      onClick={() => {
                        setSearch('');
                        setPage(0);
                      }}
                    >
                      <ClearIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ) : undefined,
              },
            }}
          />

          <FormControl size="small" sx={{ minWidth: 200 }}>
            <InputLabel id="catalogue-sort-label">Sort Catalogue</InputLabel>
            <Select
              labelId="catalogue-sort-label"
              label="Sort Catalogue"
              value={sortPreset}
              onChange={(e) => {
                setSortPreset(e.target.value as SortPreset);
                setPage(0);
              }}
            >
              <MenuItem value="newest">Newest Arrivals</MenuItem>
              <MenuItem value="price_asc">Price: Low to High</MenuItem>
              <MenuItem value="price_desc">Price: High to Low</MenuItem>
              <MenuItem value="name_asc">Name: A to Z</MenuItem>
            </Select>
          </FormControl>
        </Stack>
      </Card>

      {isFetching && !isLoading && <LinearProgress sx={{ mb: 2, borderRadius: 1 }} />}

      {isLoading ? (
        <LoadingState message="Loading storefront catalogue..." />
      ) : products.length === 0 ? (
        <EmptyState
          icon={<StorefrontOutlinedIcon />}
          title="No active products available"
          description={
            search
              ? 'No active products matched your search query. Try a different keyword.'
              : 'Add and activate products in Product Management to display them in the storefront.'
          }
          action={
            search ? (
              <Button variant="outlined" onClick={() => setSearch('')}>
                Clear Search
              </Button>
            ) : (
              <Button component={RouterLink} to="/products/manage" variant="contained">
                Go to Product Management
              </Button>
            )
          }
        />
      ) : (
        <>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: 'repeat(2, 1fr)',
                lg: 'repeat(3, 1fr)',
              },
              gap: 2.5,
            }}
          >
            {products.map((product) => {
              const inCartQty = getItemQuantity(product.id);
              const outOfStock = product.stockQuantity <= 0;
              const atMaxStock = !outOfStock && inCartQty >= product.stockQuantity;

              return (
                <Card
                  key={product.id}
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'border-color 150ms ease, box-shadow 150ms ease',
                    '&:hover': {
                      borderColor: '#94A3B8',
                      boxShadow: '0 6px 18px rgba(15, 23, 42, 0.06)',
                    },
                  }}
                >
                  <CardContent sx={{ flexGrow: 1, p: 2.5 }}>
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      spacing={1}
                      sx={{ mb: 1.5 }}
                    >
                      <Typography
                        variant="caption"
                        sx={{
                          fontFamily: 'monospace',
                          bgcolor: '#F1F5F9',
                          color: '#334155',
                          px: 1,
                          py: 0.35,
                          borderRadius: 1,
                          fontWeight: 600,
                        }}
                      >
                        {product.sku}
                      </Typography>
                      <StockLevelChip stockQuantity={product.stockQuantity} />
                    </Stack>

                    <Typography variant="h6" sx={{ fontSize: '1.05rem', mb: 0.75 }}>
                      {product.name}
                    </Typography>

                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{
                        minHeight: 42,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {product.description || 'Enterprise-grade catalog item.'}
                    </Typography>

                    <Divider sx={{ my: 2 }} />

                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="baseline"
                    >
                      <Box>
                        <Typography variant="caption" color="text.secondary" display="block">
                          Unit Price
                        </Typography>
                        <Typography
                          variant="h5"
                          className="tabular-nums"
                          sx={{ color: 'text.primary', fontWeight: 700 }}
                        >
                          {formatCurrency(product.price)}
                        </Typography>
                      </Box>

                      {inCartQty > 0 && (
                        <Chip
                          size="small"
                          color="primary"
                          variant="outlined"
                          label={`${inCartQty} in cart`}
                        />
                      )}
                    </Stack>
                  </CardContent>

                  <CardActions sx={{ px: 2.5, pb: 2.5, pt: 0 }}>
                    <Button
                      fullWidth
                      variant={outOfStock || atMaxStock ? 'outlined' : 'contained'}
                      startIcon={<AddShoppingCartIcon />}
                      disabled={outOfStock || atMaxStock}
                      onClick={() => handleAddToCart(product)}
                    >
                      {outOfStock
                        ? 'Out of Stock'
                        : atMaxStock
                          ? `Max Stock Reached (${product.stockQuantity})`
                          : 'Add to Cart'}
                    </Button>
                  </CardActions>
                </Card>
              );
            })}
          </Box>

          {totalPages > 1 && (
            <Stack alignItems="center" sx={{ mt: 4 }}>
              <Pagination
                count={totalPages}
                page={page + 1}
                onChange={(_, nextPage) => setPage(nextPage - 1)}
                color="primary"
                shape="rounded"
              />
            </Stack>
          )}
        </>
      )}
    </Box>
  );
}
