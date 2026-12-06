import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ImagePlus, Loader2, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { Button, Dialog, Input, Select } from '../../../components/ui/index.js';
import { FOOD_TYPES } from '../../../constants/enums.js';
import { useToast } from '../../../hooks/useToast.js';
import { normalizeApiError } from '../../../utils/errorNormalizer.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { productSchema } from '../schemas/menuSchemas.js';
import {
  buildCreateProductPayload,
  buildUpdateProductPayload,
  createProductRequest,
  updateProductRequest,
  uploadProductImageRequest,
} from '../services/productService.js';

/**
 * Create or Edit Product modal.
 * On creation, supports inline variant creation (enforcing at most one default variant).
 */
export function ProductFormModal({ product, categories = [], open, onClose }) {
  const isEditing = Boolean(product);
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [formError, setFormError] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: {
      categoryId: '',
      name: '',
      description: '',
      imageUrl: '',
      sku: '',
      foodType: 'VEG',
      basePrice: '',
      taxRate: '5',
      hsnSacCode: '',
      sortOrder: 0,
      isAvailable: true,
      isActive: true,
      variants: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'variants',
  });

  const watchedVariants = watch('variants');
  const watchedImageUrl = watch('imageUrl');

  const handleImageFileSelect = async (file) => {
    if (!file) return;
    setFormError('');
    setUploadingImage(true);
    try {
      const result = await uploadProductImageRequest(file);
      if (result?.imageUrl) {
        setValue('imageUrl', result.imageUrl, { shouldDirty: true, shouldValidate: true });
        showToast({
          title: 'Image uploaded',
          description: 'Product photo uploaded to storage.',
          variant: 'success',
        });
      }
    } catch (err) {
      const normalized = normalizeApiError(err);
      setFormError(normalized.message || 'Failed to upload product image.');
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  useEffect(() => {
    if (!open) return;
    setFormError('');
    if (product) {
      reset({
        categoryId: product.categoryId || '',
        name: product.name || '',
        description: product.description || '',
        imageUrl: product.imageUrl || '',
        sku: product.sku || '',
        foodType: product.foodType || 'VEG',
        basePrice: product.basePrice ?? '',
        taxRate: product.taxRate ?? '0',
        hsnSacCode: product.hsnSacCode || '',
        sortOrder: product.sortOrder ?? 0,
        isAvailable: product.isAvailable ?? true,
        isActive: product.isActive ?? true,
        variants: [],
      });
    } else {
      reset({
        categoryId: categories[0]?.id || '',
        name: '',
        description: '',
        imageUrl: '',
        sku: '',
        foodType: 'VEG',
        basePrice: '',
        taxRate: '5',
        hsnSacCode: '',
        sortOrder: 0,
        isAvailable: true,
        isActive: true,
        variants: [],
      });
    }
  }, [open, product, categories, reset]);

  const mutation = useMutation({
    mutationFn: (values) =>
      isEditing
        ? updateProductRequest({
            productId: product.id,
            payload: buildUpdateProductPayload(values),
          })
        : createProductRequest(buildCreateProductPayload(values)),
    onSuccess: async (saved) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['products'] }),
        queryClient.invalidateQueries({ queryKey: ['categories'] }),
        queryClient.invalidateQueries({ queryKey: ['menu'] }),
      ]);
      showToast({
        title: isEditing ? 'Product updated' : 'Product created',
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

  const handleDefaultVariantToggle = (selectedIndex, checked) => {
    watchedVariants.forEach((_, idx) => {
      setValue(`variants.${idx}.isDefault`, idx === selectedIndex ? checked : false);
    });
  };

  const categoryOptions = categories.map((c) => ({ value: c.id, label: c.name }));

  return (
    <Dialog
      open={open}
      onClose={() => !mutation.isPending && onClose()}
      title={isEditing ? `Edit Product: ${product.name}` : 'Add Menu Product'}
      description={
        isEditing
          ? 'Update product pricing, tax, and availability. Manage variants from the Variants modal.'
          : 'Create a menu item with optional size/portion variants.'
      }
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
            label="Category"
            required
            placeholder="Select category"
            options={categoryOptions}
            error={errors.categoryId?.message}
            {...register('categoryId')}
          />
          <Select
            label="Food Type"
            required
            options={FOOD_TYPES}
            error={errors.foodType?.message}
            {...register('foodType')}
          />
        </div>

        <Input
          label="Product Name"
          placeholder="e.g., Cappuccino"
          required
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label="Description (Optional)"
          placeholder="Double espresso with velvety steamed milk foam"
          error={errors.description?.message}
          {...register('description')}
        />

        {/* Product Image Upload + URL Preview */}
        <div className="space-y-2 rounded-lg border border-border bg-ivory/70 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-text-primary">
              Product Photo (Optional)
            </span>
            {watchedImageUrl && (
              <button
                type="button"
                onClick={() => setValue('imageUrl', '', { shouldDirty: true, shouldValidate: true })}
                className="inline-flex items-center gap-1 text-xs font-medium text-text-muted hover:text-danger"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Remove photo
              </button>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface text-text-muted">
              {watchedImageUrl ? (
                <img
                  src={watchedImageUrl}
                  alt="Product preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <ImagePlus className="h-5 w-5" aria-hidden="true" />
              )}
            </div>

            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => handleImageFileSelect(e.target.files?.[0])}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploadingImage}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploadingImage ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                      Upload Image
                    </>
                  )}
                </Button>
                <span className="text-[11px] text-text-muted">
                  JPG, PNG, WebP or GIF (max 5 MB)
                </span>
              </div>

              <Input
                placeholder="Or paste an image URL (https://...)"
                error={errors.imageUrl?.message}
                {...register('imageUrl')}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label="Base Price (₹)"
            type="number"
            step="0.01"
            min="0"
            placeholder="160.00"
            required
            error={errors.basePrice?.message}
            {...register('basePrice')}
          />
          <Input
            label="GST Tax Rate (%)"
            type="number"
            step="0.01"
            min="0"
            max="100"
            placeholder="5"
            error={errors.taxRate?.message}
            {...register('taxRate')}
          />
          <Input
            label="Sort Order"
            type="number"
            min="0"
            error={errors.sortOrder?.message}
            {...register('sortOrder')}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="SKU (Optional)"
            placeholder="COF-CAP-01"
            error={errors.sku?.message}
            {...register('sku')}
          />
          <Input
            label="HSN/SAC Code (Optional)"
            placeholder="996331"
            error={errors.hsnSacCode?.message}
            {...register('hsnSacCode')}
          />
        </div>

        <div className="flex flex-wrap gap-6 rounded-md border border-border bg-subtle/40 px-4 py-3">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-text-primary cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-border text-brand focus:ring-accent"
              {...register('isAvailable')}
            />
            <span>Available for ordering</span>
          </label>
          <label className="inline-flex items-center gap-2 text-sm font-medium text-text-primary cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-border text-brand focus:ring-accent"
              {...register('isActive')}
            />
            <span>Active in catalog</span>
          </label>
        </div>

        {!isEditing && (
          <div className="space-y-3 rounded-lg border border-border p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-text-primary">
                  Inline Variants (Optional)
                </h3>
                <p className="text-xs text-text-secondary">
                  Add size or portion options (e.g., Regular, Large). At most one can be default.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  append({
                    name: '',
                    price: '',
                    isDefault: fields.length === 0,
                    isAvailable: true,
                    sortOrder: fields.length,
                  })
                }
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Variant
              </Button>
            </div>

            {fields.map((field, index) => (
              <div
                key={field.id}
                className="grid grid-cols-1 gap-3 rounded-md border border-border bg-subtle/30 p-3 sm:grid-cols-12 sm:items-start"
              >
                <div className="sm:col-span-5">
                  <Input
                    label="Variant Name"
                    placeholder="Regular"
                    required
                    error={errors.variants?.[index]?.name?.message}
                    {...register(`variants.${index}.name`)}
                  />
                </div>
                <div className="sm:col-span-3">
                  <Input
                    label="Price (₹)"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="180"
                    required
                    error={errors.variants?.[index]?.price?.message}
                    {...register(`variants.${index}.price`)}
                  />
                </div>
                <div className="sm:col-span-3 flex flex-col gap-1.5 sm:pt-7">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-text-primary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(watchedVariants?.[index]?.isDefault)}
                      onChange={(e) => handleDefaultVariantToggle(index, e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-border text-brand"
                    />
                    <span>Default</span>
                  </label>
                  {errors.variants?.[index]?.isDefault?.message && (
                    <p className="text-xs text-danger">
                      {errors.variants[index].isDefault.message}
                    </p>
                  )}
                </div>
                <div className="sm:col-span-1 sm:pt-6 flex justify-end">
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    aria-label={`Remove variant ${index + 1}`}
                    className="rounded p-1.5 text-danger hover:bg-danger-soft"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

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
            {isEditing ? 'Save Changes' : 'Create Product'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
