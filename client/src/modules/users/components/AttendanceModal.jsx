import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Dialog, Input, Select } from '../../../components/ui/index.js';
import { ATTENDANCE_STATUSES } from '../../../constants/enums.js';
import { useToast } from '../../../hooks/useToast.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { emptyToUndefined } from '../../../utils/formatters.js';
import { attendanceSchema } from '../schemas/teamSchemas.js';
import { markAttendanceRequest } from '../services/teamService.js';

/**
 * Mark daily staff attendance modal (`POST /users/attendance`).
 */
export function AttendanceModal({ employee, open, onClose }) {
  const { showToast } = useToast();
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(attendanceSchema),
    defaultValues: {
      date: new Date().toISOString().slice(0, 10),
      status: 'PRESENT',
      notes: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    setFormError('');
    reset({
      date: new Date().toISOString().slice(0, 10),
      status: 'PRESENT',
      notes: '',
    });
  }, [open, reset]);

  const mutation = useMutation({
    mutationFn: (values) => {
      const notes = emptyToUndefined(values.notes);
      return markAttendanceRequest({
        employeeId: employee.id,
        date: values.date,
        status: values.status,
        ...(notes ? { notes } : {}),
      });
    },
    onSuccess: (att) => {
      showToast({
        title: 'Attendance recorded',
        description: `${employee.fullName} marked ${att.status} for ${String(att.date).slice(0, 10)}.`,
        variant: 'success',
      });
      onClose();
    },
    onError: (err) => {
      const normalized = handleApiError(err, setError);
      setFormError(normalized.message);
    },
  });

  if (!employee) return null;

  return (
    <Dialog
      open={open}
      onClose={() => !mutation.isPending && onClose()}
      title={`Mark Attendance — ${employee.fullName}`}
      description={employee.designation}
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
            label="Date"
            type="date"
            required
            error={errors.date?.message}
            {...register('date')}
          />
          <Select
            label="Status"
            required
            options={ATTENDANCE_STATUSES}
            error={errors.status?.message}
            {...register('status')}
          />
        </div>

        <Input
          label="Notes (Optional)"
          placeholder="Morning shift"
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
            Save Attendance
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
