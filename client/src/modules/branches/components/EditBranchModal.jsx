import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Dialog, Input } from '../../../components/ui/index.js';
import { useAuth } from '../../../hooks/useAuth.js';
import { useToast } from '../../../hooks/useToast.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { updateBranchSchema } from '../schemas/branchSchemas.js';
import { buildUpdateBranchPayload, updateBranchRequest } from '../services/branchService.js';

/**
 * Modal form for editing an existing branch (`PATCH /branches/:branchId`, owner-only).
 */
export function EditBranchModal({ branch, open, onClose }) {
  const queryClient = useQueryClient();
  const { branch: authBranch, updateAuthContext } = useAuth();
  const { showToast } = useToast();
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(updateBranchSchema),
    defaultValues: {
      name: '',
      phone: '',
      address: '',
      city: '',
      state: '',
      pincode: '',
      isActive: true,
    },
  });

  useEffect(() => {
    if (open && branch) {
      setFormError('');
      reset({
        name: branch.name || '',
        phone: branch.phone || '',
        address: branch.address || '',
        city: branch.city || '',
        state: branch.state || '',
        pincode: branch.pincode || '',
        isActive: branch.isActive ?? true,
      });
    }
  }, [open, branch, reset]);

  const mutation = useMutation({
    mutationFn: (params) => updateBranchRequest(params),
    onSuccess: async (updatedBranch) => {
      if (authBranch?.id === updatedBranch.id) {
        updateAuthContext({ branch: updatedBranch });
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['branches'] }),
        queryClient.invalidateQueries({ queryKey: ['branch', updatedBranch.id] }),
      ]);
      showToast({
        title: 'Branch updated',
        description: `${updatedBranch.name} has been saved.`,
        variant: 'success',
      });
      onClose();
    },
    onError: (err) => {
      const normalized = handleApiError(err, setError, [
        'name',
        'phone',
        'address',
        'city',
        'state',
        'pincode',
        'isActive',
      ]);
      setFormError(normalized.message);
    },
  });

  if (!branch) return null;

  const onSubmit = (values) => {
    setFormError('');
    mutation.mutate({
      branchId: branch.id,
      payload: buildUpdateBranchPayload(values, Boolean(branch.isMain)),
    });
  };

  return (
    <Dialog
      open={open}
      onClose={() => !mutation.isPending && onClose()}
      title={`Edit Branch: ${branch.name}`}
      description={`Branch code ${branch.code} is permanent and cannot be modified.`}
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
          label="Branch Name"
          required
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label="Phone"
          type="tel"
          placeholder="+91 9876543210"
          error={errors.phone?.message}
          {...register('phone')}
        />

        <Input
          label="Address"
          placeholder="Street address"
          error={errors.address?.message}
          {...register('address')}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input label="City" error={errors.city?.message} {...register('city')} />
          <Input label="State" error={errors.state?.message} {...register('state')} />
          <Input label="Pincode" error={errors.pincode?.message} {...register('pincode')} />
        </div>

        <div className="rounded-md border border-border bg-subtle/40 p-3">
          <label className="flex items-center gap-2.5 text-sm font-medium text-text-primary cursor-pointer">
            <input
              type="checkbox"
              disabled={Boolean(branch.isMain)}
              className="h-4 w-4 rounded border-border text-brand focus:ring-accent disabled:opacity-60"
              {...register('isActive')}
            />
            <span>Branch is active</span>
          </label>
          {branch.isMain && (
            <p className="mt-1 text-xs text-text-muted">
              The main branch cannot be deactivated.
            </p>
          )}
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
            Save Changes
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
