import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChefHat, Clock, RefreshCw, Volume2, VolumeX, Wifi, WifiOff } from 'lucide-react';
import { useState } from 'react';
import {
  Badge,
  Button,
  Dialog,
  ErrorState,
  Input,
  SkeletonCard,
} from '../../../components/ui/index.js';
import { useBranch } from '../../../hooks/useBranch.js';
import { useSocket } from '../../../hooks/useSocket.js';
import { useToast } from '../../../hooks/useToast.js';
import { cn } from '../../../utils/cn.js';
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
  {
    status: 'PENDING',
    title: 'New / Pending',
    badgeVariant: 'warning',
    borderAccent: 'border-t-warning',
  },
  {
    status: 'ACCEPTED',
    title: 'Accepted (Stock Reserved)',
    badgeVariant: 'info',
    borderAccent: 'border-t-info',
  },
  {
    status: 'PREPARING',
    title: 'Preparing',
    badgeVariant: 'accent',
    borderAccent: 'border-t-accent',
  },
  {
    status: 'READY',
    title: 'Ready to Serve',
    badgeVariant: 'success',
    borderAccent: 'border-t-success',
  },
];

function formatElapsedMinutes(createdAt) {
  if (!createdAt) return '0m';
  const diffMin = Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000));
  return `${diffMin}m`;
}

/**
 * High-contrast dark operational Kitchen Display System (KDS) Kanban Board (`/app/kitchen`).
 */
export function KitchenDisplayPage() {
  const { currentBranch } = useBranch();
  const { isConnected } = useSocket();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [rejectingOrder, setRejectingOrder] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);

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
    <div className="space-y-5 rounded-2xl bg-[#151A17] p-4 text-[#F4F2ED] sm:p-6">
      {/* KDS Top Control Bar */}
      <div className="flex flex-col gap-3 border-b border-[#2B332E] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#243D32] text-white">
              <ChefHat className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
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
          <p className="mt-1 text-sm text-[#B8B6AE]">
            FIFO preparation queue{currentBranch ? ` · ${currentBranch.name}` : ''}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            aria-label={soundEnabled ? 'Mute kitchen alerts' : 'Enable kitchen alerts'}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#3C4640] bg-[#1D2420] px-3 text-xs font-medium text-[#F4F2ED] hover:bg-[#242C27]"
          >
            {soundEnabled ? (
              <>
                <Volume2 className="h-4 w-4 text-accent" /> Sound On
              </>
            ) : (
              <>
                <VolumeX className="h-4 w-4 text-[#8E8D86]" /> Muted
              </>
            )}
          </button>

          <Button
            variant="outline"
            onClick={() => refetch()}
            isLoading={isFetching}
            className="border-[#3C4640] bg-[#1D2420] text-white hover:bg-[#242C27]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh Queue
          </Button>
        </div>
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
                className="flex flex-col space-y-3 rounded-xl border border-[#2B332E] bg-[#1B211E] p-3"
              >
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-sm font-bold tracking-wide text-white">{col.title}</h2>
                  <Badge variant={col.badgeVariant} className="tabular-nums">
                    {columnOrders.length}
                  </Badge>
                </div>

                {columnOrders.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-[#2E3732] bg-[#151A17]/60 py-10 text-center text-xs text-[#8E8D86]">
                    No {col.status.toLowerCase()} orders
                  </p>
                ) : (
                  <div className="space-y-3">
                    {columnOrders.map((order) => (
                      <div
                        key={order.id}
                        className={cn(
                          'rounded-xl border border-[#2E3732] border-t-4 bg-[#222925] p-4 shadow-card',
                          col.borderAccent
                        )}
                      >
                        <div className="flex items-start justify-between gap-2 border-b border-[#2E3732] pb-2.5">
                          <div>
                            <h3 className="font-mono text-base font-bold text-white">
                              {order.orderNumber}
                            </h3>
                            <p className="mt-0.5 text-xs font-medium text-[#C58B55]">
                              {order.source} · {order.type.replace('_', ' ')}
                              {order.table?.tableNumber ? ` · T-${order.table.tableNumber}` : ''}
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="inline-flex items-center gap-1 rounded bg-[#151A17] px-2 py-0.5 text-xs font-bold tabular-nums text-[#F4F2ED]">
                              <Clock className="h-3 w-3 text-[#C58B55]" />
                              {formatElapsedMinutes(order.createdAt)}
                            </span>
                            <p className="mt-1 text-[10px] text-[#8E8D86]">
                              {formatDateTime(order.createdAt)}
                            </p>
                          </div>
                        </div>

                        <ul className="mt-3 space-y-2 text-sm">
                          {(order.items || []).map((item) => (
                            <li
                              key={item.id}
                              className="border-b border-[#2E3732]/70 pb-1.5 last:border-0"
                            >
                              <span className="font-semibold text-white">
                                {item.quantity}× {item.productName}
                                {item.variantName ? ` (${item.variantName})` : ''}
                              </span>
                              {item.notes && (
                                <p className="mt-1 rounded bg-[#332716] px-2 py-0.5 text-xs text-[#F4CE8E]">
                                  Note: {item.notes}
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>

                        <div className="mt-4 flex flex-wrap gap-2">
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
                                className="border-[#3C4640] bg-[#1B211E] text-[#F5ABA7] hover:bg-[#371F1D]"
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
                              className="w-full bg-[#C58B55] text-white hover:bg-[#B27A46]"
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
                      </div>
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
