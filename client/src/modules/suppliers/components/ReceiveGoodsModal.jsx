import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button, Dialog, Input } from '../../../components/ui/index.js';
import { useToast } from '../../../hooks/useToast.js';
import { normalizeApiError } from '../../../utils/errorNormalizer.js';
import { emptyToUndefined } from '../../../utils/formatters.js';
import { receiveGoodsRequest } from '../services/supplierService.js';

/**
 * Receive Goods (GRN) modal (`POST /purchases/:poId/receive`).
 * Supports partial or full delivery and atomically updates inventory onHandQty.
 */
export function ReceiveGoodsModal({ purchaseOrder, open, onClose }) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [notes, setNotes] = useState('');
  const [quantities, setQuantities] = useState({});
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!open || !purchaseOrder) return;
    setFormError('');
    setNotes('');
    const initial = {};
    for (const item of purchaseOrder.items || []) {
      const remaining = Math.max(
        0,
        Number(item.orderedQty ?? 0) - Number(item.receivedQty ?? 0)
      );
      initial[item.ingredientId] = remaining > 0 ? String(remaining) : '';
    }
    setQuantities(initial);
  }, [open, purchaseOrder]);

  const mutation = useMutation({
    mutationFn: (payload) => receiveGoodsRequest({ poId: purchaseOrder.id, payload }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['purchase-orders'] }),
        queryClient.invalidateQueries({ queryKey: ['ingredients'] }),
        queryClient.invalidateQueries({ queryKey: ['stock-movements'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] }),
      ]);
      showToast({
        title: 'Goods received (GRN)',
        description: 'Ingredient stock has been incremented.',
        variant: 'success',
      });
      onClose();
    },
    onError: (err) => {
      setFormError(normalizeApiError(err).message);
    },
  });

  if (!purchaseOrder) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');

    const items = (purchaseOrder.items || [])
      .map((item) => ({
        ingredientId: item.ingredientId,
        receivedQty: Number(quantities[item.ingredientId] || 0),
      }))
      .filter((item) => item.receivedQty > 0);

    if (items.length === 0) {
      setFormError('Enter a positive received quantity for at least one ingredient.');
      return;
    }

    const cleanNotes = emptyToUndefined(notes);
    mutation.mutate({
      ...(cleanNotes ? { notes: cleanNotes } : {}),
      items,
    });
  };

  return (
    <Dialog
      open={open}
      onClose={() => !mutation.isPending && onClose()}
      title={`Receive Goods — ${purchaseOrder.poNumber || 'PO'}`}
      description={`Supplier: ${purchaseOrder.supplier?.name || '—'}`}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border border-danger/40 bg-danger-soft/70 p-3 text-sm text-danger-foreground"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <div className="space-y-3">
          {(purchaseOrder.items || []).map((item) => (
            <div
              key={item.id || item.ingredientId}
              className="flex items-center justify-between gap-4 rounded-md border border-border bg-subtle/30 p-3"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-text-primary">
                  {item.ingredient?.name || item.ingredientId}
                </p>
                <p className="text-xs text-text-secondary">
                  Ordered: {item.orderedQty} • Previously received: {item.receivedQty ?? '0.000'}{' '}
                  {item.ingredient?.unit || ''}
                </p>
              </div>
              <div className="w-32 shrink-0">
                <Input
                  aria-label={`Receive qty for ${item.ingredient?.name || item.ingredientId}`}
                  type="number"
                  step="0.001"
                  min="0"
                  value={quantities[item.ingredientId] ?? ''}
                  onChange={(e) =>
                    setQuantities((prev) => ({
                      ...prev,
                      [item.ingredientId]: e.target.value,
                    }))
                  }
                />
              </div>
            </div>
          ))}
        </div>

        <Input
          label="GRN Notes (Optional)"
          placeholder="Invoice #INV-889 checked"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        <div className="flex justify-end gap-3 border-t border-border pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={mutation.isPending}
          >
            Cancel
          </Button>
          <Button type="submit" isLoading={mutation.isPending} disabled={mutation.isPending}>
            Confirm Receipt
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
