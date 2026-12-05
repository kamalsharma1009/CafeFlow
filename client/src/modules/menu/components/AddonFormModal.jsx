import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Dialog, Input, Select } from '../../../components/ui/index.js';
import { FOOD_TYPES } from '../../../constants/enums.js';
import { useToast } from '../../../hooks/useToast.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { addonSchema } from '../schemas/menuSchemas.js';
import {
  buildCreateAddonPayload,
  buildUpdateAddonPayload,
  createAddonRequest,
  updateAddonRequest,
} from '../services/productService.js';

/**
 * Create or Edit Add-on modal (`POST /addons` | `PATCH /addons/:addonId`).
 * Supports cafe-wide add-ons (`productId: null`) or product-specific add-ons.
 */
export function AddonFormModal({ addon, products = [], open, onClose }) {
  const isEditing = Boolean(addon);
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
    resolver: zodResolver(addonSchema),
    defaultValues: {
      productId: '',
      name: '',
      price: '',
      foodType: 'VEG',
      isAvailable: true,
      isActive: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    setFormError('');
    if (addon) {
      reset({
        productId: addon.productId || '',
        name: addon.name || '',
        price: addon.price ?? '',
        foodType: addon.foodType || 'VEG',
        isAvailable: addon.isAvailable ?? true,
        isActive: addon.isActive ?? true,
      });
    } else {
      reset({
        productId: '',
        name: '',
        price: '',
        foodType: 'VEG',
        isAvailable: true,
        isActive: true,
      });
    }
  }, [open, addon, reset]);

  const mutation = useMutation({
    mutationFn: (values) =>
      isEditing
        ? updateAddonRequest({
            addonId: addon.id,
            payload: buildUpdateAddonPayload(values),
          })
        : createAddonRequest(buildCreateAddonPayload(values)),
    onSuccess: async (saved) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['addons'] }),
        queryClient.invalidateQueries({ queryKey: ['products'] }),
        queryClient.invalidateQueries({ queryKey: ['menu'] }),
      ]);
      showToast({
        title: isEditing ? 'Add-on updated' : 'Add-on created',
        description: `${saved.name} has been saved.`,
        variant: 'success',
      });
      onClose();
    },
    onError: (err) => {
      const normalized = handleApiError(err, setError);
      setFormError(normalized.message);
    },
  });

  const productOptions = [
    { value: '', label: 'Cafe-wide (Available for all products)' },
    ...products.map((p) => ({ value: p.id, label: p.name })),
  ];

  return (
    <Dialog
      open={open}
      onClose={() => !mutation.isPending && onClose()}
      title={isEditing ? `Edit Add-on: ${addon.name}` : 'Create Add-on'}
      description="Configure extra toppings, shots, or modifiers."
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

        <Input
          label="Add-on Name"
          placeholder="e.g., Extra Espresso Shot"
          required
          error={errors.name?.message}
          {...register('name')}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Price (₹)"
            type="number"
            step="0.01"
            min="0"
            placeholder="40.00"
            required
            error={errors.price?.message}
            {...register('price')}
          />
          <Select
            label="Food Type"
            required
            options={FOOD_TYPES}
            error={errors.foodType?.message}
            {...register('foodType')}
          />
        </div>

        <Select
          label="Scope"
          options={productOptions}
          error={errors.productId?.message}
          {...register('productId')}
        />

        <div className="flex flex-wrap gap-6 rounded-md border border-border bg-subtle/40 px-4 py-3">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-text-primary cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-border text-brand"
              {...register('isAvailable')}
            />
            <span>Available</span>
          </label>
          <label className="inline-flex items-center gap-2 text-sm font-medium text-text-primary cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-border text-brand"
              {...register('isActive')}
            />
            <span>Active</span>
          </label>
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
            {isEditing ? 'Save Changes' : 'Create Add-on'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
