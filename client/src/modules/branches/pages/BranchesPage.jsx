import { useQuery } from '@tanstack/react-query';
import { Building2, Eye, Lock, Pencil, Plus, RefreshCw } from 'lucide-react';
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
import { CreateBranchModal } from '../components/CreateBranchModal.jsx';
import { EditBranchModal } from '../components/EditBranchModal.jsx';
import { listBranchesRequest } from '../services/branchService.js';

/**
 * Branch management listing page (`GET /branches`, owner `POST / PATCH`).
 */
export function BranchesPage() {
  const { user } = useAuth();
  const isOwner = Boolean(user?.isOwner);

  const [createOpen, setCreateOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState(null);

  const {
    data: branches = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['branches'],
    queryFn: listBranchesRequest,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-text-primary">Branches</h1>
            {isFetching && !isLoading && (
              <span className="inline-flex items-center gap-1 text-xs text-text-muted">
                <RefreshCw className="h-3 w-3 animate-spin" aria-hidden="true" />
                Refreshing
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-text-secondary">
            Manage outlet locations, branch codes, contact details, and status.
          </p>
        </div>

        {isOwner && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Branch
          </Button>
        )}
      </div>

      {!isOwner && (
        <div className="flex items-center gap-2.5 rounded-lg border border-border bg-subtle/60 px-4 py-3 text-sm text-text-secondary">
          <Lock className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
          <span>Only cafe owners can create or edit branches.</span>
        </div>
      )}

      {isLoading ? (
        <SkeletonTable rows={3} />
      ) : isError ? (
        <ErrorState
          title="Unable to load branches"
          message={error?.message || 'Failed to fetch cafe branches.'}
          onRetry={() => refetch()}
          isRetrying={isFetching}
        />
      ) : branches.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No branches found"
          description="No branches are currently registered for this cafe."
          action={
            isOwner ? (
              <Button onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add First Branch
              </Button>
            ) : null
          }
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Branch Name</TableHead>
              <TableHead>Code</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {branches.map((branch) => {
              const locationParts = [branch.address, branch.city, branch.state]
                .filter(Boolean)
                .join(', ');

              return (
                <TableRow key={branch.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-text-primary">{branch.name}</span>
                      {branch.isMain && <Badge variant="primary">Main</Badge>}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-text-secondary">
                    {branch.code}
                  </TableCell>
                  <TableCell className="text-text-secondary">{branch.phone || '—'}</TableCell>
                  <TableCell className="max-w-xs truncate text-text-secondary">
                    {locationParts || '—'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={branch.isActive ? 'success' : 'danger'}>
                      {branch.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center justify-end gap-2">
                      <Link to={`/app/branches/${branch.id}`}>
                        <Button variant="outline" size="sm">
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Details
                        </Button>
                      </Link>
                      {isOwner && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingBranch(branch)}
                          aria-label={`Edit ${branch.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}

      {isOwner && (
        <>
          <CreateBranchModal open={createOpen} onClose={() => setCreateOpen(false)} />
          <EditBranchModal
            branch={editingBranch}
            open={Boolean(editingBranch)}
            onClose={() => setEditingBranch(null)}
          />
        </>
      )}
    </div>
  );
}
