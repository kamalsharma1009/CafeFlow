import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck, Plus, RefreshCw, Shield, Users } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  SkeletonTable,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/index.js';
import { useAuth } from '../../../hooks/useAuth.js';
import { useBranch } from '../../../hooks/useBranch.js';
import { useToast } from '../../../hooks/useToast.js';
import { normalizeApiError } from '../../../utils/errorNormalizer.js';
import { formatCurrency } from '../../../utils/formatters.js';
import { AssignRolesModal } from '../components/AssignRolesModal.jsx';
import { AttendanceModal } from '../components/AttendanceModal.jsx';
import { EmployeeFormModal } from '../components/EmployeeFormModal.jsx';
import {
  listEmployeesRequest,
  listRolesRequest,
  updateUserStatusRequest,
} from '../services/teamService.js';

/**
 * Employees, Staff Accounts & Daily Attendance Page (`/app/employees`).
 */
export function EmployeesPage() {
  const { user: currentUser } = useAuth();
  const isOwner = Boolean(currentUser?.isOwner);
  const { currentBranch } = useBranch();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [scopeToBranch, setScopeToBranch] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [attendanceEmployee, setAttendanceEmployee] = useState(null);
  const [rolesEmployee, setRolesEmployee] = useState(null);

  const branchId = scopeToBranch ? currentBranch?.id : undefined;

  const {
    data: employees = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['employees', { branchId }],
    queryFn: () => listEmployeesRequest({ branchId }),
  });

  const { data: roles = [] } = useQuery({
    queryKey: ['roles'],
    queryFn: listRolesRequest,
  });

  const statusMutation = useMutation({
    mutationFn: ({ userId, isActive }) =>
      updateUserStatusRequest({ userId, payload: { isActive } }),
    onSuccess: async (updated) => {
      await queryClient.invalidateQueries({ queryKey: ['employees'] });
      showToast({
        title: updated.isActive ? 'User activated' : 'User deactivated',
        variant: 'info',
      });
    },
    onError: (err) => {
      showToast({
        title: 'Status update failed',
        description: normalizeApiError(err).message,
        variant: 'error',
      });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
              Employees &amp; Attendance
            </h1>
            {isFetching && !isLoading && (
              <span className="inline-flex items-center gap-1 text-xs text-text-muted">
                <RefreshCw className="h-3 w-3 animate-spin" aria-hidden="true" />
                Refreshing
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-text-secondary">
            Manage cafe staff records, optional login accounts, RBAC roles, and daily attendance.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/app/roles">
            <Button variant="outline">
              <Shield className="h-4 w-4" aria-hidden="true" />
              Roles &amp; Permissions
            </Button>
          </Link>
          <Button onClick={() => setAddModalOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Employee
          </Button>
        </div>
      </div>

      {currentBranch && (
        <label className="inline-flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
          <input
            type="checkbox"
            checked={scopeToBranch}
            onChange={(e) => setScopeToBranch(e.target.checked)}
            className="h-4 w-4 rounded border-border text-brand"
          />
          <span>Filter by selected branch ({currentBranch.name})</span>
        </label>
      )}

      {isLoading ? (
        <SkeletonTable rows={4} />
      ) : isError ? (
        <ErrorState
          title="Unable to load employees"
          message={error?.message}
          onRetry={() => refetch()}
        />
      ) : employees.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No employees added yet"
          description="Add baristas, cashiers, kitchen staff, and branch managers."
          action={
            <Button onClick={() => setAddModalOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add First Employee
            </Button>
          }
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead>Designation</TableHead>
              <TableHead>Branch</TableHead>
              <TableHead>Login &amp; Roles</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {employees.map((emp) => {
              const linkedUser = emp.user;
              const isPrimaryOwner = Boolean(linkedUser?.isPrimaryOwner);
              const assignedRoleNames = (linkedUser?.userRoles || [])
                .map((ur) => ur.role?.name)
                .filter(Boolean);

              return (
                <TableRow key={emp.id}>
                  <TableCell>
                    <div>
                      <span className="font-medium text-text-primary">{emp.fullName}</span>
                      <p className="text-xs text-text-secondary">
                        {[emp.phone, emp.email].filter(Boolean).join(' • ') || 'No contact'}
                      </p>
                      {emp.salary && (
                        <p className="text-[11px] text-text-muted">
                          Salary: {formatCurrency(emp.salary)}
                        </p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{emp.designation}</TableCell>
                  <TableCell className="text-text-secondary">
                    {emp.branch?.name || 'All Branches'}
                  </TableCell>
                  <TableCell>
                    {!linkedUser ? (
                      <Badge variant="neutral">No Login</Badge>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {isPrimaryOwner && <Badge variant="primary">Primary Owner</Badge>}
                        {linkedUser.isOwner && !isPrimaryOwner && (
                          <Badge variant="primary">Owner</Badge>
                        )}
                        {assignedRoleNames.map((roleName) => (
                          <Badge key={roleName} variant="accent">
                            {roleName}
                          </Badge>
                        ))}
                        {!linkedUser.isOwner && assignedRoleNames.length === 0 && (
                          <Badge variant="neutral">Staff Login</Badge>
                        )}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    {linkedUser ? (
                      <Badge variant={linkedUser.isActive ? 'success' : 'danger'}>
                        {linkedUser.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    ) : (
                      <Badge variant="success">Staff</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setAttendanceEmployee(emp)}
                      >
                        <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Attendance
                      </Button>
                      {isOwner && linkedUser && !isPrimaryOwner && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setRolesEmployee(emp)}
                          >
                            Roles
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={statusMutation.isPending}
                            onClick={() =>
                              statusMutation.mutate({
                                userId: linkedUser.id,
                                isActive: !linkedUser.isActive,
                              })
                            }
                          >
                            {linkedUser.isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}

      <EmployeeFormModal
        roles={roles}
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
      />

      <AttendanceModal
        employee={attendanceEmployee}
        open={Boolean(attendanceEmployee)}
        onClose={() => setAttendanceEmployee(null)}
      />

      <AssignRolesModal
        employee={rolesEmployee}
        roles={roles}
        open={Boolean(rolesEmployee)}
        onClose={() => setRolesEmployee(null)}
      />
    </div>
  );
}
