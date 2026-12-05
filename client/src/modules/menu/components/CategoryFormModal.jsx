import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Dialog, Input } from '../../../components/ui/index.js';
import { useToast } from '../../../hooks/useToast.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { categorySchema } from '../schemas/menuSchemas.js';
import {
  buildCreateCategoryPayload,
  buildUpdateCategoryPayload,
  createCategoryRequest,
  updateCategoryRequest,
} from '../services/categoryService.js';

/**
 * Create or Edit Category modal (`POST /categories` | `PATCH /categories/:categoryId`).
 */
export function CategoryFormModal({ category, open, onClose }) {
  const isEditing = Boolean(category);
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
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: '',
      description: '',
      sortOrder: 0,
      isActive: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    setFormError('');
    if (category) {
      reset({
        name: category.name || '',
        description: category.description || '',
        sortOrder: category.sortOrder ?? 0,
        isActive: category.isActive ?? true,
      });
    } else {
      reset({
        name: '',
        description: '',
        sortOrder: 0,
        isActive: true,
      });
    }
  }, [open, category, reset]);

  const mutation = useMutation({
    mutationFn: (values) =>
      isEditing
        ? updateCategoryRequest({
            categoryId: category.id,
            payload: buildUpdateCategoryPayload(values),
          })
        : createCategoryRequest(buildCreateCategoryPayload(values)),
    onSuccess: async (saved) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['categories'] }),
        queryClient.invalidateQueries({ queryKey: ['menu'] }),
      ]);
      showToast({
        title: isEditing ? 'Category updated' : 'Category created',
        description: `${saved.name} has been saved.`,
        variant: 'success',
      });
      onClose();
    },
    onError: (err) => {
      const normalized = handleApiError(err, setError, [
        'name',
        'description',
        'sortOrder',
        'isActive',
      ]);
      setFormError(normalized.message);
    },
  });

  const onSubmit = (values) => {
    setFormError('');
    mutation.mutate(values);
  };

  return (
    <Dialog
      open={open}
      onClose={() => !mutation.isPending && onClose()}
      title={isEditing ? `Edit Category: ${category.name}` : 'New Menu Category'}
      description="Organize your menu items into clear sections for POS and QR ordering."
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

        <Input
          label="Category Name"
          placeholder="e.g., Hot Coffees"
          required
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label="Description (Optional)"
          placeholder="Espresso-based classics and signature pours"
          error={errors.description?.message}
          {...register('description')}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Sort Order"
            type="number"
            min={0}
            max={10000}
            error={errors.sortOrder?.message}
            {...register('sortOrder')}
          />

          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2.5 text-sm font-medium text-text-primary cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-border text-brand focus:ring-accent"
                {...register('isActive')}
              />
              <span>Active on menu</span>
            </label>
          </div>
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
            {isEditing ? 'Save Changes' : 'Create Category'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
