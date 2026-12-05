import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { Button, Dialog, Input, Select } from '../../../components/ui/index.js';
import { useBranch } from '../../../hooks/useBranch.js';
import { useToast } from '../../../hooks/useToast.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { emptyToUndefined } from '../../../utils/formatters.js';
import { purchaseOrderSchema } from '../schemas/supplierSchemas.js';
import { createPurchaseOrderRequest } from '../services/supplierService.js';

/**
 * Create Purchase Order modal (`POST /purchases`).
 */
export function PurchaseOrderModal({ suppliers = [], ingredients = [], open, onClose }) {
  const { currentBranch } = useBranch();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [formError, setFormError] = useState('');

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(purchaseOrderSchema),
    defaultValues: {
      supplierId: '',
      notes: '',
      items: [{ ingredientId: '', orderedQty: '', unitCost: '' }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });

  useEffect(() => {
    if (!open) return;
    setFormError('');
    reset({
      supplierId: suppliers[0]?.id || '',
      notes: '',
      items: [
        {
          ingredientId: ingredients[0]?.id || '',
          orderedQty: '',
          unitCost: ingredients[0]?.costPerUnit ?? '',
        },
      ],
    });
  }, [open, suppliers, ingredients, reset]);

  const mutation = useMutation({
    mutationFn: (values) => {
      const notes = emptyToUndefined(values.notes);
      return createPurchaseOrderRequest({
        ...(currentBranch?.id ? { branchId: currentBranch.id } : {}),
        supplierId: values.supplierId,
        ...(notes ? { notes } : {}),
        items: values.items.map((item) => ({
          ingredientId: item.ingredientId,
          orderedQty: Number(item.orderedQty),
          unitCost: Number(item.unitCost),
        })),
      });
    },
    onSuccess: async (po) => {
      await queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      showToast({
        title: `Purchase Order ${po.poNumber || ''} created`,
        description: 'Ready to receive goods once delivered.',
        variant: 'success',
      });
      onClose();
    },
    onError: (err) => {
      const normalized = handleApiError(err, setError);
      setFormError(normalized.message);
    },
  });

  return (
    <Dialog
      open={open}
      onClose={() => !mutation.isPending && onClose()}
      title="Create Purchase Order"
      description="Order branch ingredients from a supplier."
      className="max-w-2xl"
    >
      <form
        onSubmit={handleSubmit((values) => {
          setFormError('');
          mutation.mutate(values);
        })}
        noValidate
        className="space-y-4"
      >
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border border-danger/40 bg-danger-soft/70 p-3 text-sm text-danger-foreground"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <Select
          label="Supplier"
          required
          placeholder="Select supplier"
          options={suppliers.filter((s) => s.isActive).map((s) => ({ value: s.id, label: s.name }))}
          error={errors.supplierId?.message}
          {...register('supplierId')}
        />

        <Input
          label="Notes (Optional)"
          placeholder="Weekly roast batch"
          error={errors.notes?.message}
          {...register('notes')}
        />

        <div className="space-y-3 rounded-lg border border-border p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-text-primary">Order Items</h3>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                append({
                  ingredientId: ingredients[0]?.id || '',
                  orderedQty: '',
                  unitCost: '',
                })
              }
            >
              <Plus className="h-3.5 w-3.5" /> Add Row
            </Button>
          </div>

          {fields.map((field, index) => (
            <div key={field.id} className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-start">
              <div className="sm:col-span-5">
                <Select
                  label="Ingredient"
                  required
                  placeholder="Select ingredient"
                  options={ingredients.map((i) => ({
                    value: i.id,
                    label: `${i.name} (${i.unit})`,
                  }))}
                  error={errors.items?.[index]?.ingredientId?.message}
                  {...register(`items.${index}.ingredientId`)}
                />
              </div>
              <div className="sm:col-span-3">
                <Input
                  label="Qty"
                  type="number"
                  step="0.001"
                  min="0.001"
                  required
                  error={errors.items?.[index]?.orderedQty?.message}
                  {...register(`items.${index}.orderedQty`)}
                />
              </div>
              <div className="sm:col-span-3">
                <Input
                  label="Unit Cost (₹)"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  error={errors.items?.[index]?.unitCost?.message}
                  {...register(`items.${index}.unitCost`)}
                />
              </div>
              <div className="sm:col-span-1 sm:pt-7 flex justify-end">
                {fields.length > 1 && (
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    aria-label={`Remove item ${index + 1}`}
                    className="rounded p-1.5 text-danger hover:bg-danger-soft"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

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
            Create Purchase Order
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
