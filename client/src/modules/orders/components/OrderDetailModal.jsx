import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CreditCard, FileText, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  Badge,
  Button,
  Dialog,
  ErrorState,
  Input,
  SkeletonCard,
} from '../../../components/ui/index.js';
import { ALLOWED_ORDER_TRANSITIONS } from '../../../constants/enums.js';
import { useToast } from '../../../hooks/useToast.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { formatCurrency, formatDateTime } from '../../../utils/formatters.js';
import {
  createInvoiceRequest,
  downloadInvoicePdfRequest,
} from '../../reports/services/analyticsService.js';
import { refundSchema } from '../schemas/orderSchemas.js';
import {
  createRefundRequest,
  getOrderByIdRequest,
  updateOrderStatusRequest,
} from '../services/orderService.js';
import { OrderStatusBadge, PaymentStatusBadge } from './OrderStatusBadge.jsx';
import { PaymentModal } from './PaymentModal.jsx';

/**
 * Order inspection modal showing items, financials, status transitions,
 * status timeline, payments, and refund processing.
 */
export function OrderDetailModal({ orderId, open, onClose }) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [refundPayment, setRefundPayment] = useState(null);
  const [refundError, setRefundError] = useState('');

  const {
    data: order,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => getOrderByIdRequest(orderId),
    enabled: Boolean(open && orderId),
  });

  const statusMutation = useMutation({
    mutationFn: ({ status, reason }) =>
      updateOrderStatusRequest({ orderId, status, reason }),
    onSuccess: async (updated) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
        queryClient.invalidateQueries({ queryKey: ['order', orderId] }),
        queryClient.invalidateQueries({ queryKey: ['kitchen-orders'] }),
      ]);
      showToast({
        title: 'Order status updated',
        description: `${updated.orderNumber} is now ${updated.status}.`,
        variant: 'success',
      });
    },
    onError: (err) => {
      const normalized = handleApiError(err);
      showToast({ title: 'Status update failed', description: normalized.message, variant: 'error' });
    },
  });

  const {
    register,
    handleSubmit,
    reset: resetRefund,
    setError,
    formState: { errors: refundErrors },
  } = useForm({
    resolver: zodResolver(refundSchema),
    defaultValues: { amount: '', reason: '' },
  });

  const refundMutation = useMutation({
    mutationFn: (payload) => createRefundRequest(payload),
    onSuccess: async (refund) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
        queryClient.invalidateQueries({ queryKey: ['order', orderId] }),
      ]);
      showToast({
        title: 'Refund processed',
        description: `Refunded ${formatCurrency(refund.amount)}.`,
        variant: 'info',
      });
      setRefundPayment(null);
      setRefundError('');
      resetRefund();
    },
    onError: (err) => {
      const normalized = handleApiError(err, setError);
      setRefundError(normalized.message);
    },
  });

  const invoiceMutation = useMutation({
    mutationFn: async () => {
      const invoice = await createInvoiceRequest({ orderId });
      const blob = await downloadInvoicePdfRequest(invoice.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${invoice.invoiceNumber || 'invoice'}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return invoice;
    },
    onSuccess: async (invoice) => {
      await queryClient.invalidateQueries({ queryKey: ['invoices'] });
      showToast({
        title: `Invoice ${invoice.invoiceNumber}`,
        description: 'GST tax invoice PDF downloaded.',
        variant: 'success',
      });
    },
    onError: (err) => {
      const normalized = handleApiError(err);
      showToast({
        title: 'Invoice generation failed',
        description: normalized.message,
        variant: 'error',
      });
    },
  });

  if (!open) return null;

  const allowedNextStatuses = order ? ALLOWED_ORDER_TRANSITIONS[order.status] || [] : [];
  const remainingDue = order
    ? Math.max(0, Number(order.totalAmount ?? 0) - Number(order.paidAmount ?? 0))
    : 0;

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        title={order ? `Order ${order.orderNumber}` : 'Order Details'}
        description={
          order
            ? `${order.source} • ${order.type.replace('_', ' ')} • ${formatDateTime(order.createdAt)}`
            : 'Loading order details...'
        }
        className="max-w-2xl"
      >
        {isLoading ? (
          <SkeletonCard />
        ) : isError ? (
          <ErrorState
            title="Unable to load order"
            message={error?.message || 'Failed to fetch order details.'}
            onRetry={() => refetch()}
          />
        ) : order ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-subtle/40 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <OrderStatusBadge status={order.status} />
                <PaymentStatusBadge status={order.paymentStatus} />
                {order.branch?.name && <Badge variant="neutral">{order.branch.name}</Badge>}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {order.status !== 'CANCELLED' && order.status !== 'REJECTED' && (
                  <Button
                    size="sm"
                    variant="outline"
                    isLoading={invoiceMutation.isPending}
                    onClick={() => invoiceMutation.mutate()}
                  >
                    <FileText className="h-4 w-4" aria-hidden="true" />
                    GST Invoice PDF
                  </Button>
                )}
                {remainingDue > 0 && order.status !== 'CANCELLED' && order.status !== 'REJECTED' && (
                  <Button size="sm" onClick={() => setPaymentModalOpen(true)}>
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                    Collect Payment ({formatCurrency(remainingDue)})
                  </Button>
                )}
              </div>
            </div>

            {allowedNextStatuses.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                  Transition Order Status
                </h3>
                <div className="flex flex-wrap gap-2">
                  {allowedNextStatuses.map((nextStatus) => (
                    <Button
                      key={nextStatus}
                      size="sm"
                      variant={
                        nextStatus === 'CANCELLED' || nextStatus === 'REJECTED'
                          ? 'outline'
                          : 'primary'
                      }
                      disabled={statusMutation.isPending}
                      onClick={() => statusMutation.mutate({ status: nextStatus })}
                    >
                      Mark {nextStatus}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-text-primary">Items</h3>
              <ul className="divide-y divide-border rounded-lg border border-border">
                {(order.items || []).map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
                    <div>
                      <p className="font-medium text-text-primary">
                        {item.quantity} × {item.productName}
                        {item.variantName ? ` (${item.variantName})` : ''}
                      </p>
                      {item.notes && <p className="text-xs text-text-secondary">Note: {item.notes}</p>}
                    </div>
                    <span className="font-medium text-text-primary shrink-0">
                      {formatCurrency(item.lineTotal ?? Number(item.unitPrice) * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="rounded-lg border border-border bg-subtle/30 p-4 text-sm space-y-1.5">
                <div className="flex justify-between text-text-secondary">
                  <span>Subtotal</span>
                  <span>{formatCurrency(order.subtotalAmount)}</span>
                </div>
                <div className="flex justify-between text-text-secondary">
                  <span>Tax (GST)</span>
                  <span>{formatCurrency(order.taxAmount)}</span>
                </div>
                <div className="flex justify-between border-t border-border pt-2 font-semibold text-text-primary">
                  <span>Total</span>
                  <span>{formatCurrency(order.totalAmount)}</span>
                </div>
                <div className="flex justify-between text-xs text-text-secondary">
                  <span>Paid</span>
                  <span>{formatCurrency(order.paidAmount)}</span>
                </div>
              </div>
            </div>

            {order.payments?.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-text-primary">Payments</h3>
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {order.payments.map((payment) => (
                    <li
                      key={payment.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm"
                    >
                      <div>
                        <span className="font-medium text-text-primary">
                          {payment.method} ({payment.provider})
                        </span>
                        <span className="ml-2 text-xs text-text-secondary">
                          {formatCurrency(payment.amount)} • {payment.status}
                        </span>
                      </div>
                      {payment.status === 'SUCCEEDED' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setRefundPayment(payment);
                            setRefundError('');
                            resetRefund({ amount: payment.amount, reason: '' });
                          }}
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          Refund
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {refundPayment && (
              <form
                onSubmit={handleSubmit((values) => {
                  setRefundError('');
                  refundMutation.mutate({
                    paymentId: refundPayment.id,
                    amount: Number(values.amount),
                    reason: values.reason.trim(),
                  });
                })}
                noValidate
                className="space-y-3 rounded-lg border border-warning/40 bg-warning-soft/40 p-4"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-text-primary">
                    Process Refund ({refundPayment.method})
                  </h4>
                  <button
                    type="button"
                    onClick={() => setRefundPayment(null)}
                    className="text-xs text-text-secondary hover:underline"
                  >
                    Cancel
                  </button>
                </div>

                {refundError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded border border-danger/40 bg-danger-soft/70 p-2.5 text-xs text-danger-foreground"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-danger" />
                    <span>{refundError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    label="Refund Amount (₹)"
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    error={refundErrors.amount?.message}
                    {...register('amount')}
                  />
                  <Input
                    label="Reason"
                    placeholder="Customer cancelled item"
                    required
                    error={refundErrors.reason?.message}
                    {...register('reason')}
                  />
                </div>
                <Button type="submit" size="sm" variant="danger" isLoading={refundMutation.isPending}>
                  Confirm Refund
                </Button>
              </form>
            )}

            {order.statusHistory?.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-text-primary">Status Timeline</h3>
                <ol className="space-y-2 text-xs text-text-secondary">
                  {order.statusHistory.map((entry) => (
                    <li key={entry.id} className="flex items-center justify-between border-l-2 border-border pl-3 py-0.5">
                      <span>
                        <strong className="text-text-primary">{entry.toStatus}</strong>
                        {entry.reason ? ` — ${entry.reason}` : ''}
                      </span>
                      <span className="text-text-muted">{formatDateTime(entry.createdAt)}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        ) : null}
      </Dialog>

      <PaymentModal
        order={order}
        open={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
      />
    </>
  );
}
