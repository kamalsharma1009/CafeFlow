import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CreditCard } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Dialog, Input, Select } from '../../../components/ui/index.js';
import { PAYMENT_METHODS, PAYMENT_PROVIDERS } from '../../../constants/enums.js';
import { useToast } from '../../../hooks/useToast.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { emptyToUndefined, formatCurrency } from '../../../utils/formatters.js';
import { paymentSchema } from '../schemas/orderSchemas.js';
import { createPaymentRequest } from '../services/orderService.js';

function makeIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `pay-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Split / Full Payment collection modal (`POST /payments`).
 */
export function PaymentModal({ order, open, onClose, onPaid }) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [formError, setFormError] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(makeIdempotencyKey);

  const totalAmount = Number(order?.totalAmount ?? 0);
  const paidAmount = Number(order?.paidAmount ?? 0);
  const remainingAmount = Math.max(0, Number((totalAmount - paidAmount).toFixed(2)));

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      method: 'CASH',
      provider: 'CASH',
      amount: remainingAmount || '',
      providerPaymentId: '',
    },
  });

  useEffect(() => {
    if (!open || !order) return;
    setFormError('');
    setIdempotencyKey(makeIdempotencyKey());
    const rem = Math.max(
      0,
      Number((Number(order.totalAmount ?? 0) - Number(order.paidAmount ?? 0)).toFixed(2))
    );
    reset({
      method: 'CASH',
      provider: 'CASH',
      amount: rem > 0 ? rem.toFixed(2) : '',
      providerPaymentId: '',
    });
  }, [open, order, reset]);

  const mutation = useMutation({
    mutationFn: (payload) => createPaymentRequest(payload),
    onSuccess: async (payment) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
        queryClient.invalidateQueries({ queryKey: ['order', order.id] }),
      ]);
      showToast({
        title: 'Payment recorded',
        description: `${formatCurrency(payment.amount)} recorded via ${payment.method}.`,
        variant: 'success',
      });
      onPaid?.(payment);
      onClose();
    },
    onError: (err) => {
      const normalized = handleApiError(err, setError);
      setFormError(normalized.message);
    },
  });

  if (!order) return null;

  const onSubmit = (values) => {
    setFormError('');
    const providerPaymentId = emptyToUndefined(values.providerPaymentId);
    mutation.mutate({
      orderId: order.id,
      method: values.method,
      ...(values.provider ? { provider: values.provider } : {}),
      amount: Number(values.amount),
      idempotencyKey,
      ...(providerPaymentId ? { providerPaymentId } : {}),
    });
  };

  return (
    <Dialog
      open={open}
      onClose={() => !mutation.isPending && onClose()}
      title={`Record Payment — ${order.orderNumber}`}
      description={`Order total: ${formatCurrency(totalAmount)} • Paid: ${formatCurrency(paidAmount)} • Due: ${formatCurrency(remainingAmount)}`}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border border-danger/40 bg-danger-soft/70 p-3 text-sm text-danger-foreground"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Payment Method"
            required
            options={PAYMENT_METHODS}
            error={errors.method?.message}
            {...register('method')}
          />
          <Select
            label="Provider"
            options={[{ value: '', label: 'Default for method' }, ...PAYMENT_PROVIDERS]}
            error={errors.provider?.message}
            {...register('provider')}
          />
        </div>

        <Input
          label="Amount (₹)"
          type="number"
          step="0.01"
          min="0.01"
          hint="Supports split payments; partial amounts update order to PARTIALLY_PAID."
          required
          error={errors.amount?.message}
          {...register('amount')}
        />

        <Input
          label="Gateway Reference ID (Optional)"
          placeholder="pay_xxxx / UPI txn ref"
          error={errors.providerPaymentId?.message}
          {...register('providerPaymentId')}
        />

        <div className="flex justify-end gap-3 border-t border-border pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={mutation.isPending}
          >
            Close
          </Button>
          <Button type="submit" isLoading={mutation.isPending} disabled={mutation.isPending}>
            <CreditCard className="h-4 w-4" aria-hidden="true" />
            Record Payment
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
