import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Dialog, Input, Select } from '../../../components/ui/index.js';
import { QR_TYPES } from '../../../constants/enums.js';
import { useBranch } from '../../../hooks/useBranch.js';
import { useToast } from '../../../hooks/useToast.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { createQrSchema } from '../schemas/tableSchemas.js';
import { buildCreateQrPayload, createQrCodeRequest } from '../services/qrService.js';

/**
 * Generate Table or General QR Code modal (`POST /qr`, owner-only).
 */
export function QrCodeModal({ tables = [], open, onClose }) {
  const { currentBranch } = useBranch();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createQrSchema),
    defaultValues: {
      type: 'TABLE',
      tableId: '',
      label: '',
    },
  });

  const qrType = watch('type');

  useEffect(() => {
    if (!open) return;
    setFormError('');
    reset({
      type: tables.length > 0 ? 'TABLE' : 'GENERAL',
      tableId: tables[0]?.id || '',
      label: '',
    });
  }, [open, tables, reset]);

  const mutation = useMutation({
    mutationFn: (values) =>
      createQrCodeRequest(
        buildCreateQrPayload({
          ...values,
          branchId: currentBranch?.id,
        })
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['qr-codes'] });
      showToast({
        title: 'QR code generated',
        description: 'Guests can now scan this QR code to order.',
        variant: 'success',
      });
      onClose();
    },
    onError: (err) => {
      const normalized = handleApiError(err, setError);
      setFormError(normalized.message);
    },
  });

  const tableOptions = [
    { value: '', label: 'Select dining table' },
    ...tables
      .filter((t) => t.isActive)
      .map((t) => ({
        value: t.id,
        label: `Table ${t.tableNumber} (${t.capacity} seats)`,
      })),
  ];

  return (
    <Dialog
      open={open}
      onClose={() => !mutation.isPending && onClose()}
      title="Generate QR Code"
      description="Create an unguessable Table QR (Dine-In) or General Counter QR."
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

        <Select
          label="QR Type"
          required
          options={QR_TYPES}
          error={errors.type?.message}
          {...register('type')}
        />

        {qrType === 'TABLE' && (
          <Select
            label="Dining Table"
            required
            options={tableOptions}
            error={errors.tableId?.message}
            {...register('tableId')}
          />
        )}

        <Input
          label="Label (Optional)"
          placeholder={qrType === 'TABLE' ? 'Window Table 1' : 'Counter Standee'}
          error={errors.label?.message}
          {...register('label')}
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
            Generate QR
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
