import { Link } from 'react-router-dom';
import { Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { OrderStatusChip } from './StatusChip';
import type { OrderSummaryResponse } from '../../types/api';
import { formatCurrency, formatDateTime } from '../../utils/format';

export function OrdersTable({ orders, recent = false }: { orders: OrderSummaryResponse[]; recent?: boolean }) {
  return (
    <TableContainer>
      <Table className="orders-table" aria-label={recent ? 'Recent orders' : 'Orders'}>
        <TableHead>
          <TableRow>
            <TableCell>Order number</TableCell>
            <TableCell>Customer</TableCell>
            <TableCell>Created</TableCell>
            <TableCell>Items</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="right">Total</TableCell>
            <TableCell align="right">Action</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {orders.map(order => {
            const url = `/orders/${order.id}`;
            return (
              <TableRow key={order.id} hover>
                <TableCell className="order-number"><Link to={url}>{order.orderNumber}</Link></TableCell>
                <TableCell className="order-contact">
                  <strong>{order.customerName}</strong>
                  <small>{order.customerEmail}</small>
                  {!recent && <small>{order.customerPhone}</small>}
                </TableCell>
                <TableCell className="order-date">{formatDateTime(order.createdAt)}</TableCell>
                <TableCell className="order-size">
                  {order.itemCount} {order.itemCount === 1 ? 'line' : 'lines'}
                  <small>{order.totalQuantity} {order.totalQuantity === 1 ? 'unit' : 'units'}</small>
                </TableCell>
                <TableCell className="order-status"><OrderStatusChip status={order.status} /></TableCell>
                <TableCell align="right" className="order-total tabular-nums">{formatCurrency(order.totalAmount)}</TableCell>
                <TableCell align="right" className="order-details">
                  <Button size="small" component={Link} to={url} aria-label={`View details for ${order.orderNumber}`}
                    endIcon={<ChevronRightIcon />}>{recent ? 'View' : 'Details'}</Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
