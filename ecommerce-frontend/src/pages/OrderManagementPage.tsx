import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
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
  Select,
  TablePagination,
  TextField,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import { PageHeader } from '../components/common/PageHeader';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { EmptyState } from '../components/common/EmptyState';
import { LoadingState } from '../components/common/LoadingState';
import { OrdersTable } from '../components/common/OrdersTable';
import { orderStyles } from '../components/common/StatusChip';
import { useOrdersList } from '../hooks/useOrders';
import {
  ORDER_STATUS_LIST,
  type OrderSortField,
  type OrderStatus,
  type SortDirection,
} from '../types/api';

type StatusFilter = 'ALL' | OrderStatus;

export function OrderManagementPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [sortBy, setSortBy] = useState<OrderSortField>('createdAt');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  const { data, isLoading, isFetching, error, refetch } = useOrdersList({
    search,
    status: statusFilter === 'ALL' ? undefined : statusFilter,
    page,
    size,
    sortBy,
    sortDir,
  });

  const orders = data?.content ?? [];
  const totalElements = data?.totalElements ?? 0;

  return (
    <Box>
      <PageHeader
        title="Orders"
        subtitle="Track customer orders from checkout to delivery."
        actions={
          <Button
            component={RouterLink}
            to="/catalogue"
            variant="contained"
            startIcon={<StorefrontOutlinedIcon />}
          >
            New order
          </Button>
        }
      />

      {error && (
        <ErrorAlert
          error={error}
          title="Unable to load orders"
          onRetry={() => void refetch()}
        />
      )}

      {/* Search & Status Filters */}
      <Card className="filter-panel">
        <div className="filter-grid">
          <TextField
            label="Search orders"
            placeholder="Order number, customer or email"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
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
                      aria-label="Clear order search"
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

          <FormControl size="small">
            <InputLabel id="order-status-filter-label">Status</InputLabel>
            <Select
              labelId="order-status-filter-label"
              label="Status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as StatusFilter);
                setPage(0);
              }}
            >
              <MenuItem value="ALL">All Statuses</MenuItem>
              {ORDER_STATUS_LIST.map((status) => (
                <MenuItem key={status} value={status}>
                  {orderStyles[status].label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small">
            <InputLabel id="order-sort-by-label">Sort By</InputLabel>
            <Select
              labelId="order-sort-by-label"
              label="Sort By"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as OrderSortField);
                setPage(0);
              }}
            >
              <MenuItem value="createdAt">Created Date</MenuItem>
              <MenuItem value="updatedAt">Updated Date</MenuItem>
              <MenuItem value="orderNumber">Order Number</MenuItem>
              <MenuItem value="customerName">Customer Name</MenuItem>
              <MenuItem value="totalAmount">Total Amount</MenuItem>
              <MenuItem value="status">Status</MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small">
            <InputLabel id="order-sort-dir-label">Direction</InputLabel>
            <Select
              labelId="order-sort-dir-label"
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
        </div>
      </Card>

      <Card>
        {isFetching && !isLoading && <LinearProgress />}

        {isLoading ? (
          <LoadingState message="Loading customer orders..." />
        ) : orders.length === 0 ? (
          <Box sx={{ p: 3 }}>
            <EmptyState
              icon={<ReceiptLongOutlinedIcon />}
              title="No matching orders found"
              description={
                search || statusFilter !== 'ALL'
                  ? 'Try clearing your search term or selecting a different status filter.'
                  : 'Once customers submit orders through checkout, they will appear here.'
              }
              action={
                search || statusFilter !== 'ALL' ? (
                  <Button
                    variant="outlined"
                    onClick={() => {
                      setSearch('');
                      setStatusFilter('ALL');
                      setPage(0);
                    }}
                  >
                    Reset Filters
                  </Button>
                ) : (
                  <Button component={RouterLink} to="/catalogue" variant="contained">
                    Go to Catalogue
                  </Button>
                )
              }
            />
          </Box>
        ) : (
          <>
            <OrdersTable orders={orders} />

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
    </Box>
  );
}
