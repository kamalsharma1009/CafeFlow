import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Dialog, Input, Select } from '../../../components/ui/index.js';
import { TABLE_STATUSES } from '../../../constants/enums.js';
import { useBranch } from '../../../hooks/useBranch.js';
import { useToast } from '../../../hooks/useToast.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { tableSchema } from '../schemas/tableSchemas.js';
import { createTableRequest, updateTableRequest } from '../services/tableService.js';

/**
 * Create or Edit Dining Table modal (`POST /tables` | `PATCH /tables/:tableId`).
 */
export function TableFormModal({ table, open, onClose }) {
  const isEditing = Boolean(table);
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
    resolver: zodResolver(tableSchema),
    defaultValues: {
      tableNumber: '',
      capacity: 4,
      status: 'AVAILABLE',
      isActive: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    setFormError('');
    if (table) {
      reset({
        tableNumber: table.tableNumber || '',
        capacity: table.capacity ?? 4,
        status: table.status || 'AVAILABLE',
        isActive: table.isActive ?? true,
      });
    } else {
      reset({
        tableNumber: '',
        capacity: 4,
        status: 'AVAILABLE',
        isActive: true,
      });
    }
  }, [open, table, reset]);

  const mutation = useMutation({
    mutationFn: (values) => {
      if (isEditing) {
        return updateTableRequest({
          tableId: table.id,
          payload: {
            tableNumber: values.tableNumber.trim(),
            capacity: Number(values.capacity),
            status: values.status,
            isActive: Boolean(values.isActive),
          },
        });
      }
      return createTableRequest({
        ...(currentBranch?.id ? { branchId: currentBranch.id } : {}),
        tableNumber: values.tableNumber.trim(),
        capacity: Number(values.capacity),
        status: values.status,
      });
    },
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: ['tables'] });
      showToast({
        title: isEditing ? 'Table updated' : 'Table created',
        description: `Table ${saved.tableNumber} has been saved.`,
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
      title={isEditing ? `Edit Table ${table.tableNumber}` : 'Add Dining Table'}
      description="Configure table identifier, seating capacity, and floor status."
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
            label="Table Number / Label"
            placeholder="e.g., T-01 or Patio-2"
            required
            error={errors.tableNumber?.message}
            {...register('tableNumber')}
          />
          <Input
            label="Seating Capacity"
            type="number"
            min={1}
            max={50}
            required
            error={errors.capacity?.message}
            {...register('capacity')}
          />
        </div>

        <Select
          label="Table Status"
          required
          options={TABLE_STATUSES}
          error={errors.status?.message}
          {...register('status')}
        />

        {isEditing && (
          <label className="inline-flex items-center gap-2 text-sm font-medium text-text-primary cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-border text-brand"
              {...register('isActive')}
            />
            <span>Active on floor</span>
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
            {isEditing ? 'Save Changes' : 'Create Table'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
