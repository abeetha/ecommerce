import { useState } from 'react';
import {
  Box,
  Button,
  Card,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  LinearProgress,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import SearchIcon from '@mui/icons-material/Search';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import ClearIcon from '@mui/icons-material/Clear';
import { PageHeader } from '../components/common/PageHeader';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { EmptyState } from '../components/common/EmptyState';
import { LoadingState } from '../components/common/LoadingState';
import { ProductActiveChip, StockLevelChip } from '../components/common/StatusChip';
import { ProductFormDialog } from '../components/products/ProductFormDialog';
import { useProductsList, useUpdateProductStatus } from '../hooks/useProducts';
import { useNotification } from '../state/NotificationContext';
import { parseApiError } from '../api/client';
import type { ProductResponse, ProductSortField, SortDirection } from '../types/api';
import { formatCurrency, formatDateTime } from '../utils/format';

type ActiveFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

export function ProductManagementPage() {
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>('ALL');
  const [sortBy, setSortBy] = useState<ProductSortField>('createdAt');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const { notifySuccess, notifyError } = useNotification();
  const statusMutation = useUpdateProductStatus();

  const activeParam =
    activeFilter === 'ALL' ? undefined : activeFilter === 'ACTIVE';

  const { data, isLoading, isFetching, error, refetch } = useProductsList({
    search,
    active: activeParam,
    page,
    size,
    sortBy,
    sortDir,
  });

  const handleOpenCreate = () => {
    setEditingProductId(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (productId: number) => {
    setEditingProductId(productId);
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingProductId(null);
  };

  const handleToggleStatus = async (product: ProductResponse) => {
    const nextActive = !product.active;
    setTogglingId(product.id);
    try {
      const updated = await statusMutation.mutateAsync({
        id: product.id,
        payload: { active: nextActive },
      });
      notifySuccess(
        `"${updated.name}" is now ${updated.active ? 'active' : 'inactive'}.`,
      );
    } catch (err) {
      notifyError(parseApiError(err).message);
    } finally {
      setTogglingId(null);
    }
  };

  const products = data?.content ?? [];
  const totalElements = data?.totalElements ?? 0;

  return (
    <Box>
      <PageHeader
        eyebrow="CATALOG ADMINISTRATION"
        title="Product Management"
        subtitle="Create, update, search, and manage active status and stock quantities for catalog SKUs."
        actions={
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleOpenCreate}
          >
            New Product
          </Button>
        }
      />

      {error && (
        <ErrorAlert
          error={error}
          title="Unable to load products"
          onRetry={() => void refetch()}
        />
      )}

      {/* Filters Toolbar */}
      <Card sx={{ mb: 2.5, p: 2 }}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={2}
          alignItems={{ xs: 'stretch', md: 'center' }}
        >
          <TextField
            label="Search products"
            placeholder="Search by SKU, name, or description..."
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
                      aria-label="Clear search"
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

          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel id="product-status-filter-label">Status</InputLabel>
            <Select
              labelId="product-status-filter-label"
              label="Status"
              value={activeFilter}
              onChange={(e) => {
                setActiveFilter(e.target.value as ActiveFilter);
                setPage(0);
              }}
            >
              <MenuItem value="ALL">All Products</MenuItem>
              <MenuItem value="ACTIVE">Active Only</MenuItem>
              <MenuItem value="INACTIVE">Inactive Only</MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 165 }}>
            <InputLabel id="product-sort-by-label">Sort By</InputLabel>
            <Select
              labelId="product-sort-by-label"
              label="Sort By"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as ProductSortField);
                setPage(0);
              }}
            >
              <MenuItem value="createdAt">Created Date</MenuItem>
              <MenuItem value="updatedAt">Updated Date</MenuItem>
              <MenuItem value="name">Name</MenuItem>
              <MenuItem value="sku">SKU</MenuItem>
              <MenuItem value="price">Price</MenuItem>
              <MenuItem value="stockQuantity">Stock Quantity</MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 130 }}>
            <InputLabel id="product-sort-dir-label">Direction</InputLabel>
            <Select
              labelId="product-sort-dir-label"
              label="Direction"
              value={sortDir}
              onChange={(e) => {
                setSortDir(e.target.value as SortDirection);
                setPage(0);
              }}
            >
              <MenuItem value="desc">Descending</MenuItem>
              <MenuItem value="asc">Ascending</MenuItem>
            </Select>
          </FormControl>
        </Stack>
      </Card>

      {/* Product Table */}
      <Card>
        {isFetching && !isLoading && <LinearProgress />}

        {isLoading ? (
          <LoadingState message="Loading product catalog..." />
        ) : products.length === 0 ? (
          <Box sx={{ p: 3 }}>
            <EmptyState
              icon={<Inventory2OutlinedIcon />}
              title="No matching products found"
              description={
                search || activeFilter !== 'ALL'
                  ? 'Try adjusting your search keywords or status filter.'
                  : 'Create your first catalog product to start accepting customer orders.'
              }
              action={
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={handleOpenCreate}
                >
                  Create Product
                </Button>
              }
            />
          </Box>
        ) : (
          <>
            <TableContainer component={Paper} elevation={0}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>SKU</TableCell>
                    <TableCell>Product</TableCell>
                    <TableCell align="right">Unit Price</TableCell>
                    <TableCell>Inventory</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Updated</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {products.map((product) => (
                    <TableRow key={product.id} hover>
                      <TableCell>
                        <Typography
                          variant="body2"
                          fontWeight={600}
                          sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}
                        >
                          {product.sku}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ maxWidth: 340 }}>
                        <Typography variant="body2" fontWeight={600}>
                          {product.name}
                        </Typography>
                        {product.description && (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{
                              display: '-webkit-box',
                              WebkitLineClamp: 1,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                            }}
                          >
                            {product.description}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="right" className="tabular-nums">
                        <Typography variant="body2" fontWeight={600}>
                          {formatCurrency(product.price)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <StockLevelChip stockQuantity={product.stockQuantity} />
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <ProductActiveChip active={product.active} />
                          <Tooltip
                            title={
                              product.active ? 'Deactivate product' : 'Activate product'
                            }
                          >
                            <Switch
                              size="small"
                              checked={product.active}
                              disabled={togglingId === product.id}
                              onChange={() => void handleToggleStatus(product)}
                              slotProps={{
                                input: {
                                  'aria-label': `Toggle active status for ${product.name}`,
                                },
                              }}
                            />
                          </Tooltip>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption" color="text.secondary">
                          {formatDateTime(product.updatedAt)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<EditOutlinedIcon fontSize="small" />}
                          onClick={() => handleOpenEdit(product.id)}
                        >
                          Edit
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <TablePagination
              component="div"
              count={totalElements}
              page={page}
              onPageChange={(_, nextPage) => setPage(nextPage)}
              rowsPerPage={size}
              onRowsPerPageChange={(e) => {
                setSize(Number.parseInt(e.target.value, 10));
                setPage(0);
              }}
              rowsPerPageOptions={[5, 10, 20, 50]}
            />
          </>
        )}
      </Card>

      <ProductFormDialog
        open={dialogOpen}
        productId={editingProductId}
        onClose={handleCloseDialog}
      />
    </Box>
  );
}
