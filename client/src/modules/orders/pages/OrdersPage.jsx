import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, ClipboardList, Eye, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Button,
  EmptyState,
  ErrorState,
  Select,
  SkeletonTable,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/index.js';
import {
  ORDER_SOURCES,
  ORDER_STATUSES,
  ORDER_TYPES,
  PAYMENT_STATUSES,
} from '../../../constants/enums.js';
import { useBranch } from '../../../hooks/useBranch.js';
import { formatCurrency, formatDateTime } from '../../../utils/formatters.js';
import { OrderDetailModal } from '../components/OrderDetailModal.jsx';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/OrderStatusBadge.jsx';
import { listOrdersRequest } from '../services/orderService.js';

/**
 * Orders Management page (`/app/orders`).
 * Supports filtering by branch, status, payment status, source, and type.
 */
export function OrdersPage() {
  const { currentBranch } = useBranch();

  const [scopeToBranch, setScopeToBranch] = useState(true);
  const [status, setStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [source, setSource] = useState('');
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  const branchId = scopeToBranch ? currentBranch?.id : undefined;

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: [
      'orders',
      { branchId, status, paymentStatus, source, type, page },
    ],
    queryFn: () =>
      listOrdersRequest({
        branchId,
        status,
        paymentStatus,
        source,
        type,
        page,
        limit: 20,
      }),
  });

  const orders = data?.items || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-text-primary">Orders</h1>
            {isFetching && !isLoading && (
              <span className="inline-flex items-center gap-1 text-xs text-text-muted">
                <RefreshCw className="h-3 w-3 animate-spin" aria-hidden="true" />
                Refreshing
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-text-secondary">
            Track POS, QR, and online orders, manage statuses, and record split payments or refunds.
          </p>
        </div>

        <Link to="/app/pos">
          <Button>Open POS Terminal</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Select
          aria-label="Filter by order status"
          options={[{ value: '', label: 'All Statuses' }, ...ORDER_STATUSES]}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        />
        <Select
          aria-label="Filter by payment status"
          options={[{ value: '', label: 'All Payment Statuses' }, ...PAYMENT_STATUSES]}
          value={paymentStatus}
          onChange={(e) => {
            setPaymentStatus(e.target.value);
            setPage(1);
          }}
        />
        <Select
          aria-label="Filter by source"
          options={[{ value: '', label: 'All Channels' }, ...ORDER_SOURCES]}
          value={source}
          onChange={(e) => {
            setSource(e.target.value);
            setPage(1);
          }}
        />
        <Select
          aria-label="Filter by order type"
          options={[{ value: '', label: 'All Order Types' }, ...ORDER_TYPES]}
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setPage(1);
          }}
        />
      </div>

      <div className="flex items-center justify-between">
        {currentBranch ? (
          <label className="inline-flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={scopeToBranch}
              onChange={(e) => {
                setScopeToBranch(e.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 rounded border-border text-brand"
            />
            <span>Filter by selected branch ({currentBranch.name})</span>
          </label>
        ) : (
          <span />
        )}
        <p className="text-xs text-text-muted">{pagination.total} order(s)</p>
      </div>

      {isLoading ? (
        <SkeletonTable rows={5} />
      ) : isError ? (
        <ErrorState
          title="Unable to load orders"
          message={error?.message || 'Failed to fetch orders.'}
          onRetry={() => refetch()}
          isRetrying={isFetching}
        />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No orders found"
          description="Create an order from the POS Terminal or adjust your filters."
          action={
            <Link to="/app/pos">
              <Button>New POS Order</Button>
            </Link>
          }
        />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order #</TableHead>
                <TableHead>Channel / Type</TableHead>
                <TableHead>Total / Paid</TableHead>
                <TableHead>Order Status</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>
                    <div>
                      <span className="font-mono text-xs font-semibold text-text-primary">
                        {order.orderNumber}
                      </span>
                      {order.customerName && (
                        <p className="text-xs text-text-secondary">{order.customerName}</p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-text-secondary">
                    {order.source} • {order.type.replace('_', ' ')}
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      <span className="font-medium text-text-primary">
                        {formatCurrency(order.totalAmount)}
                      </span>
                      <p className="text-xs text-text-muted">
                        Paid: {formatCurrency(order.paidAmount)}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <OrderStatusBadge status={order.status} />
                  </TableCell>
                  <TableCell>
                    <PaymentStatusBadge status={order.paymentStatus} />
                  </TableCell>
                  <TableCell className="text-xs text-text-secondary">
                    {formatDateTime(order.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedOrderId(order.id)}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      Manage
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-text-secondary">
                Page {pagination.page} of {pagination.totalPages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <OrderDetailModal
        orderId={selectedOrderId}
        open={Boolean(selectedOrderId)}
        onClose={() => setSelectedOrderId(null)}
      />
    </div>
  );
}
