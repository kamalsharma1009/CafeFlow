import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Dialog, Input, Select } from '../../../components/ui/index.js';
import { useBranch } from '../../../hooks/useBranch.js';
import { useToast } from '../../../hooks/useToast.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { createEmployeeSchema } from '../schemas/teamSchemas.js';
import {
  buildCreateEmployeePayload,
  createEmployeeRequest,
} from '../services/teamService.js';

/**
 * Add Employee modal (`POST /users/employees`).
 * Supports optional login account creation + multi-role assignment.
 */
export function EmployeeFormModal({ roles = [], open, onClose }) {
  const { branches, currentBranch } = useBranch();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createEmployeeSchema),
    defaultValues: {
      branchId: '',
      fullName: '',
      phone: '',
      email: '',
      designation: '',
      salary: '',
      joinedAt: '',
      createLogin: false,
      password: '',
      roleIds: [],
    },
  });

  const createLogin = watch('createLogin');
  const selectedRoleIds = watch('roleIds') || [];

  useEffect(() => {
    if (!open) return;
    setFormError('');
    reset({
      branchId: currentBranch?.id || '',
      fullName: '',
      phone: '',
      email: '',
      designation: '',
      salary: '',
      joinedAt: '',
      createLogin: false,
      password: '',
      roleIds: [],
    });
  }, [open, currentBranch?.id, reset]);

  const mutation = useMutation({
    mutationFn: (values) => createEmployeeRequest(buildCreateEmployeePayload(values)),
    onSuccess: async (emp) => {
      await queryClient.invalidateQueries({ queryKey: ['employees'] });
      showToast({
        title: 'Employee added',
        description: `${emp.fullName} added to team.`,
        variant: 'success',
      });
      onClose();
    },
    onError: (err) => {
      const normalized = handleApiError(err, setError);
      setFormError(normalized.message);
    },
  });

  const toggleRole = (roleId) => {
    const next = selectedRoleIds.includes(roleId)
      ? selectedRoleIds.filter((id) => id !== roleId)
      : [...selectedRoleIds, roleId];
    setValue('roleIds', next);
  };

  return (
    <Dialog
      open={open}
      onClose={() => !mutation.isPending && onClose()}
      title="Add Team Member"
      description="Create an employee profile and optionally provision CafeFlow login credentials."
      className="max-w-xl"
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
            label="Full Name"
            placeholder="Karan Mehta"
            required
            error={errors.fullName?.message}
            {...register('fullName')}
          />
          <Input
            label="Designation"
            placeholder="Head Barista"
            required
            error={errors.designation?.message}
            {...register('designation')}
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
          <Select
            label="Assigned Branch"
            options={[
              { value: '', label: 'All / Unassigned' },
              ...branches.map((b) => ({ value: b.id, label: b.name })),
            ]}
            error={errors.branchId?.message}
            {...register('branchId')}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Monthly Salary (₹, Optional)"
            type="number"
            min="0"
            step="0.01"
            error={errors.salary?.message}
            {...register('salary')}
          />
          <Input
            label="Joined Date (Optional)"
            type="date"
            error={errors.joinedAt?.message}
            {...register('joinedAt')}
          />
        </div>

        <div className="rounded-md border border-border bg-subtle/40 p-3.5 space-y-3">
          <label className="inline-flex items-center gap-2.5 text-sm font-medium text-text-primary cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-border text-brand"
              {...register('createLogin')}
            />
            <span>Create CafeFlow Login Account</span>
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label={createLogin ? 'Login Email' : 'Email (Optional)'}
              type="email"
              placeholder="karan@brewco.in"
              required={createLogin}
              error={errors.email?.message}
              {...register('email')}
            />
            {createLogin && (
              <Input
                label="Initial Password"
                type="password"
                placeholder="Min 8 characters"
                required
                error={errors.password?.message}
                {...register('password')}
              />
            )}
          </div>

          {createLogin && roles.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <p className="text-xs font-medium text-text-secondary">Assign Roles</p>
              <div className="flex flex-wrap gap-2">
                {roles.map((role) => (
                  <label
                    key={role.id}
                    className="inline-flex items-center gap-1.5 rounded border border-border bg-surface px-2.5 py-1 text-xs cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedRoleIds.includes(role.id)}
                      onChange={() => toggleRole(role.id)}
                      className="h-3.5 w-3.5 rounded border-border text-brand"
                    />
                    <span>{role.name}</span>
                  </label>
                ))}
              </div>
            </div>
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
            Add Employee
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
