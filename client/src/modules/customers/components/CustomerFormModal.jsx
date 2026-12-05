import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Dialog, Input } from '../../../components/ui/index.js';
import { useToast } from '../../../hooks/useToast.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { customerSchema } from '../schemas/customerSchemas.js';
import {
  buildCreateCustomerPayload,
  buildUpdateCustomerPayload,
  createCustomerRequest,
  updateCustomerRequest,
} from '../services/customerService.js';

/**
 * Create or Edit Customer modal (`POST /customers` | `PATCH /customers/:customerId`).
 */
export function CustomerFormModal({ customer, open, onClose }) {
  const isEditing = Boolean(customer);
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
    resolver: zodResolver(customerSchema),
    defaultValues: {
      fullName: '',
      phone: '',
      email: '',
      gstin: '',
      notes: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    setFormError('');
    if (customer) {
      reset({
        fullName: customer.fullName || '',
        phone: customer.phone || '',
        email: customer.email || '',
        gstin: customer.gstin || '',
        notes: customer.notes || '',
      });
    } else {
      reset({ fullName: '', phone: '', email: '', gstin: '', notes: '' });
    }
  }, [open, customer, reset]);

  const mutation = useMutation({
    mutationFn: (values) =>
      isEditing
        ? updateCustomerRequest({
            customerId: customer.id,
            payload: buildUpdateCustomerPayload(values),
          })
        : createCustomerRequest(buildCreateCustomerPayload(values)),
    onSuccess: async (saved) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['customers'] }),
        queryClient.invalidateQueries({ queryKey: ['customer', saved.id] }),
      ]);
      showToast({
        title: isEditing ? 'Customer updated' : 'Customer created',
        description: `${saved.fullName} saved to CRM.`,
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
      title={isEditing ? `Edit Customer: ${customer.fullName}` : 'Add Customer'}
      description="Store contact information and optional B2B GSTIN for invoicing."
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
          label="Full Name"
          placeholder="Rohan Verma"
          required
          error={errors.fullName?.message}
          {...register('fullName')}
        />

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
            placeholder="rohan@example.in"
            error={errors.email?.message}
            {...register('email')}
          />
        </div>

        <Input
          label="Buyer GSTIN (Optional)"
          placeholder="29ABCDE1234F1Z5"
          className="uppercase"
          error={errors.gstin?.message}
          {...register('gstin')}
        />

        <Input
          label="Notes (Optional)"
          placeholder="Prefers oat milk, regular morning guest"
          error={errors.notes?.message}
          {...register('notes')}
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
            {isEditing ? 'Save Changes' : 'Create Customer'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
