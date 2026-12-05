import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChefHat, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  ErrorState,
  Input,
  SkeletonCard,
} from '../../../components/ui/index.js';
import { useBranch } from '../../../hooks/useBranch.js';
import { useSocket } from '../../../hooks/useSocket.js';
import { useToast } from '../../../hooks/useToast.js';
import { normalizeApiError } from '../../../utils/errorNormalizer.js';
import { formatDateTime } from '../../../utils/formatters.js';
import {
  acceptKitchenOrderRequest,
  completeKitchenOrderRequest,
  listKitchenOrdersRequest,
  readyKitchenOrderRequest,
  rejectKitchenOrderRequest,
  startKitchenOrderRequest,
} from '../services/kitchenService.js';

const KDS_COLUMNS = [
  { status: 'PENDING', title: 'New / Pending', badgeVariant: 'warning' },
  { status: 'ACCEPTED', title: 'Accepted (Stock Reserved)', badgeVariant: 'info' },
  { status: 'PREPARING', title: 'Preparing', badgeVariant: 'accent' },
  { status: 'READY', title: 'Ready to Serve', badgeVariant: 'success' },
];

/**
 * Kitchen Display System (KDS) Kanban Board (`/app/kitchen`).
 */
export function KitchenDisplayPage() {
  const { currentBranch } = useBranch();
  const { isConnected } = useSocket();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [rejectingOrder, setRejectingOrder] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const branchId = currentBranch?.id;

  const {
    data: orders = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['kitchen-orders', { branchId }],
    queryFn: () => listKitchenOrdersRequest({ branchId }),
  });

  const invalidateKitchen = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['kitchen-orders'] }),
      queryClient.invalidateQueries({ queryKey: ['orders'] }),
      queryClient.invalidateQueries({ queryKey: ['ingredients'] }),
    ]);
  };

  const actionMutation = useMutation({
    mutationFn: ({ action, orderId, reason }) => {
      if (action === 'accept') return acceptKitchenOrderRequest(orderId);
      if (action === 'start') return startKitchenOrderRequest(orderId);
      if (action === 'ready') return readyKitchenOrderRequest(orderId);
      if (action === 'complete') return completeKitchenOrderRequest(orderId);
      return rejectKitchenOrderRequest({ orderId, reason });
    },
    onSuccess: async (order) => {
      await invalidateKitchen();
      setRejectingOrder(null);
      setRejectReason('');
      showToast({
        title: `Order ${order.orderNumber}`,
        description: `Moved to ${order.status}.`,
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        title: 'Kitchen action failed',
        description: normalizeApiError(err).message,
        variant: 'error',
      });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <ChefHat className="h-6 w-6 text-brand" aria-hidden="true" />
            <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
              Kitchen Display (KDS)
            </h1>
            <Badge variant={isConnected ? 'success' : 'neutral'}>
              {isConnected ? (
                <>
                  <Wifi className="h-3 w-3" aria-hidden="true" /> Live
                </>
              ) : (
                <>
                  <WifiOff className="h-3 w-3" aria-hidden="true" /> Offline
                </>
              )}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-text-secondary">
            FIFO preparation queue{currentBranch ? ` for ${currentBranch.name}` : ''}.
          </p>
        </div>

        <Button variant="outline" onClick={() => refetch()} isLoading={isFetching}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Refresh Queue
        </Button>
      </div>

      {isLoading ? (
        <SkeletonCard />
      ) : isError ? (
        <ErrorState
          title="Unable to load kitchen queue"
          message={error?.message || 'Failed to fetch kitchen orders.'}
          onRetry={() => refetch()}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {KDS_COLUMNS.map((col) => {
            const columnOrders = orders.filter((o) => o.status === col.status);

            return (
              <div
                key={col.status}
                className="flex flex-col rounded-lg border border-border bg-subtle/40 p-3 space-y-3"
              >
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-sm font-semibold text-text-primary">{col.title}</h2>
                  <Badge variant={col.badgeVariant}>{columnOrders.length}</Badge>
                </div>

                {columnOrders.length === 0 ? (
                  <p className="rounded-md border border-dashed border-border bg-surface/60 py-8 text-center text-xs text-text-muted">
                    No {col.status.toLowerCase()} orders
                  </p>
                ) : (
                  <div className="space-y-3">
                    {columnOrders.map((order) => (
                      <Card key={order.id} className="shadow-card">
                        <CardHeader className="px-4 py-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <CardTitle className="text-sm font-mono">
                                {order.orderNumber}
                              </CardTitle>
                              <p className="mt-0.5 text-[11px] text-text-secondary">
                                {order.source} • {order.type.replace('_', ' ')}
                                {order.table?.tableNumber ? ` • T-${order.table.tableNumber}` : ''}
                              </p>
                            </div>
                            <span className="text-[10px] text-text-muted">
                              {formatDateTime(order.createdAt)}
                            </span>
                          </div>
                        </CardHeader>
                        <CardContent className="px-4 py-3 space-y-3">
                          <ul className="space-y-1.5 text-xs">
                            {(order.items || []).map((item) => (
                              <li key={item.id} className="border-b border-border/50 pb-1 last:border-0">
                                <span className="font-semibold text-text-primary">
                                  {item.quantity}× {item.productName}
                                  {item.variantName ? ` (${item.variantName})` : ''}
                                </span>
                                {item.notes && (
                                  <p className="text-[11px] text-warning-foreground">
                                    Note: {item.notes}
                                  </p>
                                )}
                              </li>
                            ))}
                          </ul>

                          <div className="flex flex-wrap gap-2 pt-1">
                            {col.status === 'PENDING' && (
                              <>
                                <Button
                                  size="sm"
                                  className="flex-1"
                                  disabled={actionMutation.isPending}
                                  onClick={() =>
                                    actionMutation.mutate({ action: 'accept', orderId: order.id })
                                  }
                                >
                                  Accept
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={actionMutation.isPending}
                                  onClick={() => {
                                    setRejectingOrder(order);
                                    setRejectReason('');
                                  }}
                                >
                                  Reject
                                </Button>
                              </>
                            )}
                            {col.status === 'ACCEPTED' && (
                              <Button
                                size="sm"
                                className="w-full"
                                disabled={actionMutation.isPending}
                                onClick={() =>
                                  actionMutation.mutate({ action: 'start', orderId: order.id })
                                }
                              >
                                Start Preparing
                              </Button>
                            )}
                            {col.status === 'PREPARING' && (
                              <Button
                                size="sm"
                                className="w-full"
                                disabled={actionMutation.isPending}
                                onClick={() =>
                                  actionMutation.mutate({ action: 'ready', orderId: order.id })
                                }
                              >
                                Mark Ready
                              </Button>
                            )}
                            {col.status === 'READY' && (
                              <Button
                                size="sm"
                                variant="secondary"
                                className="w-full"
                                disabled={actionMutation.isPending}
                                onClick={() =>
                                  actionMutation.mutate({ action: 'complete', orderId: order.id })
                                }
                              >
                                Complete
                              </Button>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Dialog
        open={Boolean(rejectingOrder)}
        onClose={() => !actionMutation.isPending && setRejectingOrder(null)}
        title={`Reject Order ${rejectingOrder?.orderNumber || ''}`}
        description="Provide an optional reason for rejecting this order."
      >
        <div className="space-y-4">
          <Input
            label="Reason (Optional)"
            placeholder="Item out of stock"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setRejectingOrder(null)}
              disabled={actionMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              isLoading={actionMutation.isPending}
              onClick={() =>
                actionMutation.mutate({
                  action: 'reject',
                  orderId: rejectingOrder.id,
                  reason: rejectReason,
                })
              }
            >
              Confirm Reject
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
