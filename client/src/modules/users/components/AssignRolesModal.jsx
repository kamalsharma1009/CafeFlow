import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Button, Dialog } from '../../../components/ui/index.js';
import { useToast } from '../../../hooks/useToast.js';
import { normalizeApiError } from '../../../utils/errorNormalizer.js';
import { assignUserRolesRequest } from '../services/teamService.js';

/**
 * Assign custom RBAC roles to a linked staff user account (`PUT /permissions/users/:userId/roles`).
 */
export function AssignRolesModal({ employee, roles = [], open, onClose }) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [selectedRoleIds, setSelectedRoleIds] = useState([]);

  useEffect(() => {
    if (!open || !employee?.user) return;
    const currentIds = (employee.user.userRoles || []).map((ur) => ur.role?.id || ur.roleId);
    setSelectedRoleIds(currentIds.filter(Boolean));
  }, [open, employee]);

  const mutation = useMutation({
    mutationFn: () =>
      assignUserRolesRequest({
        userId: employee.user.id,
        roleIds: selectedRoleIds,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['employees'] });
      await queryClient.invalidateQueries({ queryKey: ['roles'] });
      showToast({
        title: 'Roles updated',
        description: `Updated permissions for ${employee.fullName}.`,
        variant: 'success',
      });
      onClose();
    },
    onError: (err) => {
      showToast({
        title: 'Failed to assign roles',
        description: normalizeApiError(err).message,
        variant: 'error',
      });
    },
  });

  if (!employee?.user) return null;

  const toggle = (roleId) => {
    setSelectedRoleIds((prev) =>
      prev.includes(roleId) ? prev.filter((id) => id !== roleId) : [...prev, roleId]
    );
  };

  return (
    <Dialog
      open={open}
      onClose={() => !mutation.isPending && onClose()}
      title={`Assign Roles — ${employee.fullName}`}
      description={employee.user.email}
    >
      <div className="space-y-4">
        {roles.length === 0 ? (
          <p className="text-sm text-text-secondary">
            No custom roles created yet. Create roles on the Roles &amp; Permissions page first.
          </p>
        ) : (
          <div className="space-y-2">
            {roles.map((role) => (
              <label
                key={role.id}
                className="flex items-start gap-2.5 rounded-md border border-border bg-surface p-3 cursor-pointer hover:bg-subtle/50"
              >
                <input
                  type="checkbox"
                  checked={selectedRoleIds.includes(role.id)}
                  onChange={() => toggle(role.id)}
                  className="mt-0.5 h-4 w-4 rounded border-border text-brand"
                />
                <div>
                  <p className="text-sm font-medium text-text-primary">{role.name}</p>
                  {role.description && (
                    <p className="text-xs text-text-secondary">{role.description}</p>
                  )}
                </div>
              </label>
            ))}
          </div>
        )}

        <div className="flex justify-end gap-3 border-t border-border pt-4">
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button
            onClick={() => mutation.mutate()}
            isLoading={mutation.isPending}
            disabled={mutation.isPending}
          >
            Save Roles
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
