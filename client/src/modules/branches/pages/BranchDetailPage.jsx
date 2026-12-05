import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Pencil } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  SkeletonCard,
} from '../../../components/ui/index.js';
import { useAuth } from '../../../hooks/useAuth.js';
import { formatDateTime } from '../../../utils/formatters.js';
import { EditBranchModal } from '../components/EditBranchModal.jsx';
import { getBranchByIdRequest } from '../services/branchService.js';

function DetailField({ label, value }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-text-muted">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-text-primary">{value || '—'}</dd>
    </div>
  );
}

/**
 * Individual branch detail screen (`GET /branches/:branchId`).
 */
export function BranchDetailPage() {
  const { branchId } = useParams();
  const { user } = useAuth();
  const isOwner = Boolean(user?.isOwner);
  const [editOpen, setEditOpen] = useState(false);

  const {
    data: branch,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['branch', branchId],
    queryFn: () => getBranchByIdRequest(branchId),
    enabled: Boolean(branchId),
  });

  if (isLoading) {
    return <SkeletonCard />;
  }

  if (isError) {
    return (
      <div className="space-y-4">
        <Link to="/app/branches" className="inline-block">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Branches
          </Button>
        </Link>
        <ErrorState
          title="Unable to load branch details"
          message={error?.message || 'Branch not found or inaccessible.'}
          onRetry={() => refetch()}
          isRetrying={isFetching}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link to="/app/branches">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Branches
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
              {branch?.name}
            </h1>
            <p className="text-xs font-mono text-text-secondary">Code: {branch?.code}</p>
          </div>
        </div>

        {isOwner && branch && (
          <Button onClick={() => setEditOpen(true)}>
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Edit Branch
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Branch Profile</CardTitle>
              <CardDescription>ID: {branch?.id}</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {branch?.isMain && <Badge variant="primary">Main Branch</Badge>}
              <Badge variant={branch?.isActive ? 'success' : 'danger'}>
                {branch?.isActive ? 'Active' : 'Inactive'}
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <dl className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <DetailField label="Branch Name" value={branch?.name} />
            <DetailField label="Branch Code" value={branch?.code} />
            <DetailField label="Phone" value={branch?.phone || 'Not provided'} />
            <DetailField label="Address" value={branch?.address || 'Not provided'} />
            <DetailField label="City" value={branch?.city || 'Not provided'} />
            <DetailField label="State" value={branch?.state || 'Not provided'} />
            <DetailField label="Pincode" value={branch?.pincode || 'Not provided'} />
            <DetailField label="Created" value={formatDateTime(branch?.createdAt)} />
            <DetailField label="Last Updated" value={formatDateTime(branch?.updatedAt)} />
          </dl>
        </CardContent>
      </Card>

      {isOwner && branch && (
        <EditBranchModal branch={branch} open={editOpen} onClose={() => setEditOpen(false)} />
      )}
    </div>
  );
}
