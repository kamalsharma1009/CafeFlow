import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { Button, Dialog, Input, Select } from '../../../components/ui/index.js';
import { useToast } from '../../../hooks/useToast.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { recipeSchema } from '../schemas/recipeSchemas.js';
import {
  buildCreateRecipePayload,
  buildUpdateRecipePayload,
  createRecipeRequest,
  updateRecipeRequest,
} from '../services/recipeService.js';

/**
 * Create or Edit Recipe modal (`POST /recipes` | `PATCH /recipes/:recipeId`).
 */
export function RecipeFormModal({ recipe, products = [], ingredients = [], open, onClose }) {
  const isEditing = Boolean(recipe);
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [formError, setFormError] = useState('');

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(recipeSchema),
    defaultValues: {
      productId: '',
      variantId: '',
      notes: '',
      isActive: true,
      items: [{ ingredientId: '', quantity: '' }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });
  const selectedProductId = watch('productId');
  const selectedProduct = products.find((p) => p.id === selectedProductId);
  const availableVariants = selectedProduct?.variants || [];

  useEffect(() => {
    if (!open) return;
    setFormError('');
    if (recipe) {
      reset({
        productId: recipe.productId,
        variantId: recipe.variantId || '',
        notes: recipe.notes || '',
        isActive: recipe.isActive ?? true,
        items: (recipe.items || []).map((item) => ({
          ingredientId: item.ingredientId,
          quantity: item.quantity,
        })),
      });
    } else {
      reset({
        productId: products[0]?.id || '',
        variantId: '',
        notes: '',
        isActive: true,
        items: [{ ingredientId: ingredients[0]?.id || '', quantity: '' }],
      });
    }
  }, [open, recipe, products, ingredients, reset]);

  const mutation = useMutation({
    mutationFn: (values) =>
      isEditing
        ? updateRecipeRequest({
            recipeId: recipe.id,
            payload: buildUpdateRecipePayload(values),
          })
        : createRecipeRequest(buildCreateRecipePayload(values)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['recipes'] });
      showToast({
        title: isEditing ? 'Recipe updated' : 'Recipe created',
        description: 'Ingredient consumption mapping saved.',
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
      title={isEditing ? `Edit Recipe: ${recipe.product?.name}` : 'Create Recipe'}
      description="Map menu products or variants to exact branch ingredient quantities."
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Product"
            required
            disabled={isEditing}
            placeholder="Select product"
            options={products.map((p) => ({ value: p.id, label: p.name }))}
            error={errors.productId?.message}
            {...register('productId', {
              onChange: () => setValue('variantId', ''),
            })}
          />
          <Select
            label="Variant (Optional)"
            disabled={isEditing || availableVariants.length === 0}
            options={[
              { value: '', label: 'Product default (all variants)' },
              ...availableVariants.map((v) => ({ value: v.id, label: v.name })),
            ]}
            error={errors.variantId?.message}
            {...register('variantId')}
          />
        </div>

        <Input
          label="Preparation Notes (Optional)"
          placeholder="18g espresso + 180ml steamed milk"
          error={errors.notes?.message}
          {...register('notes')}
        />

        <div className="space-y-3 rounded-lg border border-border p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-text-primary">Ingredients</h3>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => append({ ingredientId: ingredients[0]?.id || '', quantity: '' })}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Ingredient
            </Button>
          </div>

          {fields.map((field, index) => (
            <div key={field.id} className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-start">
              <div className="sm:col-span-7">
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
              <div className="sm:col-span-4">
                <Input
                  label="Quantity"
                  type="number"
                  step="0.001"
                  min="0.001"
                  required
                  error={errors.items?.[index]?.quantity?.message}
                  {...register(`items.${index}.quantity`)}
                />
              </div>
              <div className="sm:col-span-1 sm:pt-7 flex justify-end">
                {fields.length > 1 && (
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    aria-label={`Remove ingredient ${index + 1}`}
                    className="rounded p-1.5 text-danger hover:bg-danger-soft"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-sm font-medium text-text-primary cursor-pointer">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-border text-brand"
            {...register('isActive')}
          />
          <span>Recipe is active</span>
        </label>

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
            {isEditing ? 'Save Changes' : 'Create Recipe'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
