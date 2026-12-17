import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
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
import { ProductArt } from '../components/products/ProductArt';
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
        title="Product catalogue"
        subtitle={data ? `${data.totalElements} ${data.totalElements === 1 ? 'product' : 'products'} ${search ? 'found' : 'in the catalogue'}` : 'Browse products and check stock.'}
        actions={
          <Button
            component={RouterLink}
            to="/cart"
            variant="contained"
            startIcon={<ShoppingCartOutlinedIcon />}
          >
            <span className="tabular-nums">
              View cart ({totalQuantity})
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
      <Card className="filter-panel">
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            label="Search catalogue"
            placeholder="Name, SKU or description"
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
            <InputLabel id="catalogue-sort-label">Sort by</InputLabel>
            <Select
              labelId="catalogue-sort-label"
              label="Sort by"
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
          <div className="catalogue-grid">
            {products.map(product => {
              const inCartQty = getItemQuantity(product.id);
              const outOfStock = product.stockQuantity <= 0;
              const atMaxStock = !outOfStock && inCartQty >= product.stockQuantity;

              return (
                <Card key={product.id} className="product-card">
                  <ProductArt name={product.name} />
                  <CardContent className="product-content">
                    <Stack direction="row" alignItems="center" flexWrap="wrap" useFlexGap spacing={1}>
                      <StockLevelChip stockQuantity={product.stockQuantity} />
                      {inCartQty > 0 && <Chip size="small" color="primary" variant="outlined" label={`${inCartQty} in cart`} />}
                    </Stack>
                    <Typography variant="h6" component="h2">{product.name}</Typography>
                    <code>{product.sku}</code>
                    {product.description && <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                      {product.description}
                    </Typography>}
                  </CardContent>
                  <CardActions className="product-actions">
                    <strong className="tabular-nums">{formatCurrency(product.price)}</strong>
                    <Button variant={outOfStock || atMaxStock ? 'outlined' : 'contained'}
                      startIcon={<AddShoppingCartIcon />} disabled={outOfStock || atMaxStock}
                      onClick={() => handleAddToCart(product)}>
                      {outOfStock ? 'Out of Stock' : atMaxStock ? `Max Stock Reached (${product.stockQuantity})` : 'Add to Cart'}
                    </Button>
                  </CardActions>
                </Card>
              );
            })}
          </div>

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
