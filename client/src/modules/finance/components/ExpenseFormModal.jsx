import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Dialog, Input, Select } from '../../../components/ui/index.js';
import { EXPENSE_CATEGORIES, EXPENSE_PAYMENT_METHODS } from '../../../constants/enums.js';
import { useBranch } from '../../../hooks/useBranch.js';
import { useToast } from '../../../hooks/useToast.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { expenseSchema } from '../schemas/financeSchemas.js';
import { buildCreateExpensePayload, createExpenseRequest } from '../services/financeService.js';

/**
 * Add Expense modal (`POST /finance/expenses`).
 */
export function ExpenseFormModal({ open, onClose }) {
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
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      category: 'INGREDIENTS',
      title: '',
      amount: '',
      expenseDate: new Date().toISOString().slice(0, 10),
      paymentMethod: 'CASH',
      notes: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    setFormError('');
    reset({
      category: 'INGREDIENTS',
      title: '',
      amount: '',
      expenseDate: new Date().toISOString().slice(0, 10),
      paymentMethod: 'CASH',
      notes: '',
    });
  }, [open, reset]);

  const mutation = useMutation({
    mutationFn: (values) =>
      createExpenseRequest(
        buildCreateExpensePayload({
          ...values,
          branchId: currentBranch?.id,
        })
      ),
    onSuccess: async (expense) => {
      await queryClient.invalidateQueries({ queryKey: ['expenses'] });
      showToast({
        title: 'Expense recorded',
        description: `${expense.title} logged.`,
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
      title="Record Expense"
      description="Track rent, utilities, salaries, ingredients, and operational costs."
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
            options={EXPENSE_CATEGORIES}
            error={errors.category?.message}
            {...register('category')}
          />
          <Select
            label="Payment Method"
            required
            options={EXPENSE_PAYMENT_METHODS}
            error={errors.paymentMethod?.message}
            {...register('paymentMethod')}
          />
        </div>

        <Input
          label="Expense Title"
          placeholder="e.g., Monthly Cafe Rent"
          required
          error={errors.title?.message}
          {...register('title')}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Amount (₹)"
            type="number"
            step="0.01"
            min="0.01"
            required
            error={errors.amount?.message}
            {...register('amount')}
          />
          <Input
            label="Expense Date"
            type="date"
            required
            error={errors.expenseDate?.message}
            {...register('expenseDate')}
          />
        </div>

        <Input
          label="Notes (Optional)"
          placeholder="Paid via NEFT"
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
            Save Expense
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
