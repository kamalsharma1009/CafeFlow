import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Dialog, Input, Select } from '../../../components/ui/index.js';
import { INGREDIENT_UNITS } from '../../../constants/enums.js';
import { useBranch } from '../../../hooks/useBranch.js';
import { useToast } from '../../../hooks/useToast.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { createIngredientSchema } from '../schemas/inventorySchemas.js';
import {
  buildCreateIngredientPayload,
  createIngredientRequest,
} from '../services/inventoryService.js';

/**
 * Create Ingredient modal (`POST /inventory/ingredients`).
 */
export function CreateIngredientModal({ open, onClose }) {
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
    resolver: zodResolver(createIngredientSchema),
    defaultValues: {
      name: '',
      sku: '',
      unit: 'GRAM',
      openingStock: 0,
      reorderLevel: 0,
      costPerUnit: 0,
    },
  });

  useEffect(() => {
    if (!open) return;
    setFormError('');
    reset({
      name: '',
      sku: '',
      unit: 'GRAM',
      openingStock: 0,
      reorderLevel: 0,
      costPerUnit: 0,
    });
  }, [open, reset]);

  const mutation = useMutation({
    mutationFn: (values) =>
      createIngredientRequest(
        buildCreateIngredientPayload({
          ...values,
          branchId: currentBranch?.id,
        })
      ),
    onSuccess: async (ing) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['ingredients'] }),
        queryClient.invalidateQueries({ queryKey: ['stock-movements'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] }),
      ]);
      showToast({
        title: 'Ingredient created',
        description: `${ing.name} added to inventory.`,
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
      title="Add Ingredient"
      description="Track raw material stock levels, reorder thresholds, and recipe consumption."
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Ingredient Name"
            placeholder="e.g., Arabica Coffee Beans"
            required
            error={errors.name?.message}
            {...register('name')}
          />
          <Select
            label="Unit"
            required
            options={INGREDIENT_UNITS}
            error={errors.unit?.message}
            {...register('unit')}
          />
        </div>

        <Input
          label="SKU (Optional)"
          placeholder="ING-BEANS-01"
          error={errors.sku?.message}
          {...register('sku')}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label="Opening Stock"
            type="number"
            step="0.001"
            min="0"
            error={errors.openingStock?.message}
            {...register('openingStock')}
          />
          <Input
            label="Reorder Level"
            type="number"
            step="0.001"
            min="0"
            error={errors.reorderLevel?.message}
            {...register('reorderLevel')}
          />
          <Input
            label="Cost / Unit (₹)"
            type="number"
            step="0.01"
            min="0"
            error={errors.costPerUnit?.message}
            {...register('costPerUnit')}
          />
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
            Create Ingredient
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
