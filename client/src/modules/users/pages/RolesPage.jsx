import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, Lock, Plus, Shield } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  EmptyState,
  ErrorState,
  Input,
  SkeletonCard,
} from '../../../components/ui/index.js';
import { PERMISSION_ACTIONS, PERMISSION_RESOURCES } from '../../../constants/enums.js';
import { useAuth } from '../../../hooks/useAuth.js';
import { useToast } from '../../../hooks/useToast.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { emptyToUndefined } from '../../../utils/formatters.js';
import { createRoleSchema } from '../schemas/teamSchemas.js';
import { createRoleRequest, listRolesRequest } from '../services/teamService.js';

/**
 * Custom RBAC Roles & Permissions Matrix Page (`/app/roles`).
 */
export function RolesPage() {
  const { user } = useAuth();
  const isOwner = Boolean(user?.isOwner);
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedMatrix, setSelectedMatrix] = useState(new Set());
  const [formError, setFormError] = useState('');

  const {
    data: roles = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['roles'],
    queryFn: listRolesRequest,
  });

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createRoleSchema),
    defaultValues: { name: '', description: '' },
  });

  const createMutation = useMutation({
    mutationFn: (values) => {
      const description = emptyToUndefined(values.description);
      const permissions = Array.from(selectedMatrix).map((key) => {
        const [resource, action] = key.split(':');
        return { resource, action };
      });
      return createRoleRequest({
        name: values.name.trim(),
        ...(description ? { description } : {}),
        permissions,
      });
    },
    onSuccess: async (role) => {
      await queryClient.invalidateQueries({ queryKey: ['roles'] });
      showToast({
        title: 'Role created',
        description: `${role.name} added with ${role.rolePermissions?.length || 0} permission(s).`,
        variant: 'success',
      });
      setModalOpen(false);
      reset();
      setSelectedMatrix(new Set());
      setFormError('');
    },
    onError: (err) => {
      const normalized = handleApiError(err, setError);
      setFormError(normalized.message);
    },
  });

  const togglePermission = (resource, action) => {
    const key = `${resource}:${action}`;
    setSelectedMatrix((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link to="/app/employees">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Employees
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
              Roles &amp; Permissions
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              Define granular resource permissions for staff accounts.
            </p>
          </div>
        </div>

        {isOwner && (
          <Button
            onClick={() => {
              reset();
              setSelectedMatrix(new Set());
              setFormError('');
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Role
          </Button>
        )}
      </div>

      {!isOwner && (
        <div className="flex items-center gap-2.5 rounded-lg border border-border bg-subtle/60 px-4 py-3 text-sm text-text-secondary">
          <Lock className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
          <span>Only cafe owners can create new RBAC roles.</span>
        </div>
      )}

      {isLoading ? (
        <SkeletonCard />
      ) : isError ? (
        <ErrorState
          title="Unable to load roles"
          message={error?.message}
          onRetry={() => refetch()}
        />
      ) : roles.length === 0 ? (
        <EmptyState
          icon={Shield}
          title="No custom roles created"
          description="Create roles like Cashier, Kitchen Lead, or Branch Manager."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {roles.map((role) => (
            <Card key={role.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>{role.name}</CardTitle>
                  <Badge variant="primary">
                    {role._count?.userRoles ?? 0} user(s)
                  </Badge>
                </div>
                {role.description && <CardDescription>{role.description}</CardDescription>}
              </CardHeader>
              <CardContent>
                {(role.rolePermissions || []).length === 0 ? (
                  <p className="text-xs text-text-muted">No permissions attached.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {role.rolePermissions.map((rp) => (
                      <Badge key={rp.id || `${rp.resource}:${rp.action}`} variant="neutral">
                        {rp.resource}:{rp.action}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {isOwner && (
        <Dialog
          open={modalOpen}
          onClose={() => !createMutation.isPending && setModalOpen(false)}
          title="Create Custom Role"
          description="Select permissions across CafeFlow resources and actions."
          className="max-w-2xl"
        >
          <form
            onSubmit={handleSubmit((values) => {
              setFormError('');
              createMutation.mutate(values);
            })}
            noValidate
            className="space-y-4"
          >
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-md border border-danger/40 bg-danger-soft/70 p-3 text-sm text-danger-foreground"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Role Name"
                placeholder="Store Manager"
                required
                error={errors.name?.message}
                {...register('name')}
              />
              <Input
                label="Description (Optional)"
                placeholder="Manages POS, inventory, and staff"
                error={errors.description?.message}
                {...register('description')}
              />
            </div>

            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-subtle/60 text-text-secondary">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Resource</th>
                    {PERMISSION_ACTIONS.map((action) => (
                      <th key={action} className="px-2 py-2 text-center font-semibold">
                        {action}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {PERMISSION_RESOURCES.map((resource) => (
                    <tr key={resource}>
                      <td className="px-3 py-2 font-medium capitalize text-text-primary">
                        {resource}
                      </td>
                      {PERMISSION_ACTIONS.map((action) => (
                        <td key={action} className="px-2 py-2 text-center">
                          <input
                            type="checkbox"
                            aria-label={`${resource} ${action}`}
                            checked={selectedMatrix.has(`${resource}:${action}`)}
                            onChange={() => togglePermission(resource, action)}
                            className="h-4 w-4 rounded border-border text-brand"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-3 border-t border-border pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                disabled={createMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                isLoading={createMutation.isPending}
                disabled={createMutation.isPending}
              >
                Save Role
              </Button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}
