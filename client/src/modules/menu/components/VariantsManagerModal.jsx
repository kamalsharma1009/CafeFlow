import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Plus, Star, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Badge, Button, Dialog, Input } from '../../../components/ui/index.js';
import { useToast } from '../../../hooks/useToast.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { formatCurrency } from '../../../utils/formatters.js';
import { variantSchema } from '../schemas/menuSchemas.js';
import {
  addVariantRequest,
  deleteVariantRequest,
  updateVariantRequest,
} from '../services/productService.js';

/**
 * Manage variants on an existing product (`POST/PATCH/DELETE /products/:id/variants`).
 */
export function VariantsManagerModal({ product, open, onClose }) {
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
    resolver: zodResolver(variantSchema),
    defaultValues: {
      name: '',
      price: '',
      isDefault: false,
      isAvailable: true,
      sortOrder: 0,
    },
  });

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['products'] }),
      queryClient.invalidateQueries({ queryKey: ['menu'] }),
    ]);
  };

  const addMutation = useMutation({
    mutationFn: (values) =>
      addVariantRequest({
        productId: product.id,
        payload: {
          name: values.name.trim(),
          price: Number(values.price),
          isDefault: Boolean(values.isDefault),
          isAvailable: Boolean(values.isAvailable),
          sortOrder: Number(values.sortOrder ?? 0),
        },
      }),
    onSuccess: async (variant) => {
      await invalidate();
      reset({ name: '', price: '', isDefault: false, isAvailable: true, sortOrder: 0 });
      setFormError('');
      showToast({
        title: 'Variant added',
        description: `${variant.name} (${formatCurrency(variant.price)}) added.`,
        variant: 'success',
      });
    },
    onError: (err) => {
      const normalized = handleApiError(err, setError);
      setFormError(normalized.message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ variantId, payload }) =>
      updateVariantRequest({ productId: product.id, variantId, payload }),
    onSuccess: invalidate,
    onError: (err) => {
      const normalized = handleApiError(err);
      showToast({ title: 'Update failed', description: normalized.message, variant: 'error' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (variantId) =>
      deleteVariantRequest({ productId: product.id, variantId }),
    onSuccess: async () => {
      await invalidate();
      showToast({ title: 'Variant removed', variant: 'info' });
    },
    onError: (err) => {
      const normalized = handleApiError(err);
      showToast({ title: 'Delete failed', description: normalized.message, variant: 'error' });
    },
  });

  if (!product) return null;

  const variants = product.variants || [];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`Variants — ${product.name}`}
      description={`Base price: ${formatCurrency(product.basePrice)}. Manage size or portion variants.`}
      className="max-w-xl"
    >
      <div className="space-y-6">
        {variants.length === 0 ? (
          <p className="rounded-md border border-dashed border-border p-4 text-center text-sm text-text-secondary">
            No variants configured yet. Base price will be used directly.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {variants.map((variant) => (
              <li
                key={variant.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-medium text-sm text-text-primary">{variant.name}</span>
                  <span className="text-sm text-text-secondary">
                    {formatCurrency(variant.price)}
                  </span>
                  {variant.isDefault && (
                    <Badge variant="primary">
                      <Star className="h-3 w-3" aria-hidden="true" />
                      Default
                    </Badge>
                  )}
                  <Badge variant={variant.isAvailable ? 'success' : 'neutral'}>
                    {variant.isAvailable ? 'Available' : 'Unavailable'}
                  </Badge>
                </div>

                <div className="flex items-center gap-1.5">
                  {!variant.isDefault && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={updateMutation.isPending}
                      onClick={() =>
                        updateMutation.mutate({
                          variantId: variant.id,
                          payload: { isDefault: true },
                        })
                      }
                    >
                      Set Default
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={updateMutation.isPending}
                    onClick={() =>
                      updateMutation.mutate({
                        variantId: variant.id,
                        payload: { isAvailable: !variant.isAvailable },
                      })
                    }
                  >
                    {variant.isAvailable ? 'Disable' : 'Enable'}
                  </Button>
                  <button
                    type="button"
                    aria-label={`Delete variant ${variant.name}`}
                    disabled={deleteMutation.isPending}
                    onClick={() => deleteMutation.mutate(variant.id)}
                    className="rounded p-1.5 text-danger hover:bg-danger-soft"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <form
          onSubmit={handleSubmit((values) => {
            setFormError('');
            addMutation.mutate(values);
          })}
          noValidate
          className="space-y-4 rounded-lg border border-border bg-subtle/30 p-4"
        >
          <h3 className="text-sm font-semibold text-text-primary">Add Variant</h3>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-danger/40 bg-danger-soft/70 p-2.5 text-xs text-danger-foreground"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-danger" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Variant Name"
              placeholder="Large"
              required
              error={errors.name?.message}
              {...register('name')}
            />
            <Input
              label="Price (₹)"
              type="number"
              step="0.01"
              min="0"
              placeholder="210.00"
              required
              error={errors.price?.message}
              {...register('price')}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-sm text-text-primary cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-border text-brand"
                {...register('isDefault')}
              />
              <span>Mark as default variant</span>
            </label>

            <Button type="submit" size="sm" isLoading={addMutation.isPending}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Variant
            </Button>
          </div>
        </form>
      </div>
    </Dialog>
  );
}
