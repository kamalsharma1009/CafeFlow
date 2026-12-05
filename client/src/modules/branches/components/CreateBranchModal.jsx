import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Dialog, Input } from '../../../components/ui/index.js';
import { useToast } from '../../../hooks/useToast.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { createBranchSchema } from '../schemas/branchSchemas.js';
import { buildCreateBranchPayload, createBranchRequest } from '../services/branchService.js';

/**
 * Modal form for creating a new cafe branch (`POST /branches`, owner-only).
 */
export function CreateBranchModal({ open, onClose }) {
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
    resolver: zodResolver(createBranchSchema),
    defaultValues: {
      name: '',
      code: '',
      phone: '',
      address: '',
      city: '',
      state: '',
      pincode: '',
    },
  });

  useEffect(() => {
    if (open) {
      setFormError('');
      reset({
        name: '',
        code: '',
        phone: '',
        address: '',
        city: '',
        state: '',
        pincode: '',
      });
    }
  }, [open, reset]);

  const mutation = useMutation({
    mutationFn: (payload) => createBranchRequest(payload),
    onSuccess: async (branch) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['branches'] }),
        queryClient.invalidateQueries({ queryKey: ['cafe', 'current'] }),
      ]);
      showToast({
        title: 'Branch created',
        description: `${branch.name} (${branch.code}) has been added.`,
        variant: 'success',
      });
      onClose();
    },
    onError: (err) => {
      const normalized = handleApiError(err, setError, [
        'name',
        'code',
        'phone',
        'address',
        'city',
        'state',
        'pincode',
      ]);
      setFormError(normalized.message);
    },
  });

  const onSubmit = (values) => {
    setFormError('');
    mutation.mutate(buildCreateBranchPayload(values));
  };

  return (
    <Dialog
      open={open}
      onClose={() => !mutation.isPending && onClose()}
      title="Add New Branch"
      description="Create another outlet under your cafe workspace."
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Branch Name"
            placeholder="Indiranagar"
            required
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            label="Branch Code"
            placeholder="IND01"
            hint="2-30 characters: A-Z, 0-9, _ or -"
            className="uppercase"
            required
            error={errors.code?.message}
            {...register('code')}
          />
        </div>

        <Input
          label="Phone (Optional)"
          type="tel"
          placeholder="+91 9876543210"
          error={errors.phone?.message}
          {...register('phone')}
        />

        <Input
          label="Address (Optional)"
          placeholder="100 Feet Road, Indiranagar"
          error={errors.address?.message}
          {...register('address')}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label="City (Optional)"
            placeholder="Bengaluru"
            error={errors.city?.message}
            {...register('city')}
          />
          <Input
            label="State (Optional)"
            placeholder="Karnataka"
            error={errors.state?.message}
            {...register('state')}
          />
          <Input
            label="Pincode (Optional)"
            placeholder="560038"
            error={errors.pincode?.message}
            {...register('pincode')}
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
            Create Branch
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
