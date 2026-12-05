import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Dialog, Input } from '../../../components/ui/index.js';
import { useToast } from '../../../hooks/useToast.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { supplierSchema } from '../schemas/supplierSchemas.js';
import {
  buildCreateSupplierPayload,
  buildUpdateSupplierPayload,
  createSupplierRequest,
  updateSupplierRequest,
} from '../services/supplierService.js';

/**
 * Create or Edit Supplier modal (`POST /suppliers` | `PATCH /suppliers/:supplierId`).
 */
export function SupplierFormModal({ supplier, open, onClose }) {
  const isEditing = Boolean(supplier);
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
    resolver: zodResolver(supplierSchema),
    defaultValues: {
      name: '',
      contactName: '',
      phone: '',
      email: '',
      gstin: '',
      address: '',
      isActive: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    setFormError('');
    if (supplier) {
      reset({
        name: supplier.name || '',
        contactName: supplier.contactName || '',
        phone: supplier.phone || '',
        email: supplier.email || '',
        gstin: supplier.gstin || '',
        address: supplier.address || '',
        isActive: supplier.isActive ?? true,
      });
    } else {
      reset({
        name: '',
        contactName: '',
        phone: '',
        email: '',
        gstin: '',
        address: '',
        isActive: true,
      });
    }
  }, [open, supplier, reset]);

  const mutation = useMutation({
    mutationFn: (values) =>
      isEditing
        ? updateSupplierRequest({
            supplierId: supplier.id,
            payload: buildUpdateSupplierPayload(values),
          })
        : createSupplierRequest(buildCreateSupplierPayload(values)),
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      showToast({
        title: isEditing ? 'Supplier updated' : 'Supplier added',
        description: `${saved.name} saved.`,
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
      title={isEditing ? `Edit Supplier: ${supplier.name}` : 'Add Supplier'}
      description="Register vendors for ingredient purchase orders and goods receipts."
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
            label="Supplier Name"
            placeholder="e.g., Chikmagalur Coffee Estates"
            required
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            label="Contact Person (Optional)"
            placeholder="Vikram Gowda"
            error={errors.contactName?.message}
            {...register('contactName')}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Phone (Optional)"
            type="tel"
            placeholder="9876543210"
            error={errors.phone?.message}
            {...register('phone')}
          />
          <Input
            label="Email (Optional)"
            type="email"
            placeholder="orders@vendor.in"
            error={errors.email?.message}
            {...register('email')}
          />
        </div>

        <Input
          label="GSTIN (Optional)"
          placeholder="29ABCDE1234F1Z5"
          className="uppercase"
          error={errors.gstin?.message}
          {...register('gstin')}
        />

        <Input
          label="Address (Optional)"
          placeholder="Chikmagalur, Karnataka"
          error={errors.address?.message}
          {...register('address')}
        />

        {isEditing && (
          <label className="inline-flex items-center gap-2 text-sm font-medium text-text-primary cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-border text-brand"
              {...register('isActive')}
            />
            <span>Supplier is active</span>
          </label>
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
            {isEditing ? 'Save Changes' : 'Create Supplier'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
