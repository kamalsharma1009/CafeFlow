import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Dialog, Input, Select } from '../../../components/ui/index.js';
import { STOCK_ADJUSTMENT_TYPES } from '../../../constants/enums.js';
import { useBranch } from '../../../hooks/useBranch.js';
import { useToast } from '../../../hooks/useToast.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { stockAdjustmentSchema, wastageSchema } from '../schemas/inventorySchemas.js';
import {
  createStockAdjustmentRequest,
  recordWastageRequest,
} from '../services/inventoryService.js';

/**
 * Modal for Stock Adjustment (`POST /inventory/adjustments`) or Wastage (`POST /inventory/wastage`).
 */
export function StockActionModal({ mode = 'adjustment', ingredients = [], initialIngredientId = '', open, onClose }) {
  const isWastage = mode === 'wastage';
  const { currentBranch } = useBranch();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(isWastage ? wastageSchema : stockAdjustmentSchema),
    defaultValues: {
      ingredientId: initialIngredientId || '',
      adjustmentType: 'INCREASE',
      quantity: '',
      reason: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    setFormError('');
    reset({
      ingredientId: initialIngredientId || ingredients[0]?.id || '',
      adjustmentType: 'INCREASE',
      quantity: '',
      reason: '',
    });
  }, [open, initialIngredientId, ingredients, reset]);

  const mutation = useMutation({
    mutationFn: (values) => {
      const base = {
        ...(currentBranch?.id ? { branchId: currentBranch.id } : {}),
        ingredientId: values.ingredientId,
        quantity: Number(values.quantity),
        reason: values.reason.trim(),
      };
      if (isWastage) {
        return recordWastageRequest(base);
      }
      return createStockAdjustmentRequest({
        ...base,
        adjustmentType: values.adjustmentType,
      });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['ingredients'] }),
        queryClient.invalidateQueries({ queryKey: ['stock-movements'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] }),
      ]);
      showToast({
        title: isWastage ? 'Wastage recorded' : 'Stock adjusted',
        description: 'Inventory ledger has been updated.',
        variant: 'success',
      });
      onClose();
    },
    onError: (err) => {
      const normalized = handleApiError(err, setError);
      setFormError(normalized.message);
    },
  });

  const ingredientOptions = [
    { value: '', label: 'Select ingredient' },
    ...ingredients.map((ing) => ({
      value: ing.id,
      label: `${ing.name} (Avail: ${Number(ing.availableQty).toFixed(3)} ${ing.unit})`,
    })),
  ];

  return (
    <Dialog
      open={open}
      onClose={() => !mutation.isPending && onClose()}
      title={isWastage ? 'Record Stock Wastage' : 'Stock Adjustment'}
      description={
        isWastage
          ? 'Log spoiled, spilled, or expired stock with an audit reason.'
          : 'Increase (purchase/restock) or decrease stock safely with CAS protection.'
      }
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
          label="Ingredient"
          required
          options={ingredientOptions}
          error={errors.ingredientId?.message}
          {...register('ingredientId')}
        />

        {!isWastage && (
          <Select
            label="Adjustment Type"
            required
            options={STOCK_ADJUSTMENT_TYPES}
            error={errors.adjustmentType?.message}
            {...register('adjustmentType')}
          />
        )}

        <Input
          label="Quantity"
          type="number"
          step="0.001"
          min="0.001"
          placeholder="500"
          required
          error={errors.quantity?.message}
          {...register('quantity')}
        />

        <Input
          label="Reason"
          placeholder={isWastage ? 'Milk spoiled' : 'Vendor delivery #104'}
          required
          error={errors.reason?.message}
          {...register('reason')}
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
          <Button
            type="submit"
            variant={isWastage ? 'danger' : 'primary'}
            isLoading={mutation.isPending}
            disabled={mutation.isPending}
          >
            {isWastage ? 'Record Wastage' : 'Submit Adjustment'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
