import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Lock, Pencil, RefreshCw, Save, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  Input,
  Select,
  SkeletonCard,
} from '../../../components/ui/index.js';
import {
  BUSINESS_CATEGORIES,
  OPERATING_STRUCTURES,
  TAX_MODES,
  TIMEZONE_OPTIONS,
  getEnumLabel,
} from '../../../constants/enums.js';
import { useAuth } from '../../../hooks/useAuth.js';
import { useToast } from '../../../hooks/useToast.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { formatDateTime } from '../../../utils/formatters.js';
import { updateCafeSchema } from '../schemas/cafeSchemas.js';
import {
  buildUpdateCafePayload,
  getCurrentCafeRequest,
  updateCurrentCafeRequest,
} from '../services/cafeService.js';

function DetailField({ label, value }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-text-muted">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-text-primary">{value || '—'}</dd>
    </div>
  );
}

/**
 * Cafe Profile Management page (`GET/PATCH /cafes/current`).
 * Only cafe owners can enter edit mode or submit updates.
 */
export function CafeProfilePage() {
  const { user, updateAuthContext } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const isOwner = Boolean(user?.isOwner);

  const [isEditing, setIsEditing] = useState(false);
  const [formError, setFormError] = useState('');

  const {
    data: cafe,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['cafe', 'current'],
    queryFn: getCurrentCafeRequest,
  });

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(updateCafeSchema),
    defaultValues: {
      name: '',
      businessCategory: 'CAFE',
      operatingStructure: 'SINGLE_LOCATION',
      gstin: '',
      taxMode: 'NO_GST',
      timezone: 'Asia/Kolkata',
    },
  });

  useEffect(() => {
    if (!cafe) return;
    reset({
      name: cafe.name || '',
      businessCategory: cafe.businessCategory || 'CAFE',
      operatingStructure: cafe.operatingStructure || 'SINGLE_LOCATION',
      gstin: cafe.gstin || '',
      taxMode: cafe.taxMode || 'NO_GST',
      timezone: cafe.timezone || 'Asia/Kolkata',
    });
  }, [cafe, reset]);

  const updateMutation = useMutation({
    mutationFn: (payload) => updateCurrentCafeRequest(payload),
    onSuccess: async (updatedCafe) => {
      updateAuthContext({ cafe: updatedCafe });
      await queryClient.invalidateQueries({ queryKey: ['cafe', 'current'] });
      setIsEditing(false);
      setFormError('');
      showToast({
        title: 'Cafe profile updated',
        description: `${updatedCafe.name} details have been saved.`,
        variant: 'success',
      });
    },
    onError: (err) => {
      const normalized = handleApiError(err, setError, [
        'name',
        'businessCategory',
        'operatingStructure',
        'gstin',
        'taxMode',
        'timezone',
      ]);
      setFormError(normalized.message);
    },
  });

  const handleCancelEdit = () => {
    setFormError('');
    if (cafe) {
      reset({
        name: cafe.name || '',
        businessCategory: cafe.businessCategory || 'CAFE',
        operatingStructure: cafe.operatingStructure || 'SINGLE_LOCATION',
        gstin: cafe.gstin || '',
        taxMode: cafe.taxMode || 'NO_GST',
        timezone: cafe.timezone || 'Asia/Kolkata',
      });
    }
    setIsEditing(false);
  };

  const onSubmit = (values) => {
    if (!isOwner) return;
    setFormError('');
    updateMutation.mutate(buildUpdateCafePayload(values));
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        title="Unable to load cafe profile"
        message={error?.message || 'Failed to fetch current cafe profile.'}
        onRetry={() => refetch()}
        isRetrying={isFetching}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
              Cafe Profile
            </h1>
            {isFetching && !isLoading && (
              <span className="inline-flex items-center gap-1 text-xs text-text-muted">
                <RefreshCw className="h-3 w-3 animate-spin" aria-hidden="true" />
                Refreshing
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-text-secondary">
            Business identity, operating structure, GST settings, and regional defaults.
          </p>
        </div>

        {isOwner && !isEditing && (
          <Button onClick={() => setIsEditing(true)}>
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Edit Cafe Profile
          </Button>
        )}
      </div>

      {!isOwner && (
        <div className="flex items-center gap-2.5 rounded-lg border border-border bg-subtle/60 px-4 py-3 text-sm text-text-secondary">
          <Lock className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
          <span>Only cafe owners can edit cafe profile settings.</span>
        </div>
      )}

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>{cafe?.name}</CardTitle>
              <CardDescription>Slug: {cafe?.slug || '—'}</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={cafe?.isActive ? 'success' : 'danger'}>
                {cafe?.isActive ? 'Active' : 'Inactive'}
              </Badge>
              <Badge variant="neutral">{cafe?.currency || 'INR'}</Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {isEditing && isOwner ? (
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
              {formError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-md border border-danger/40 bg-danger-soft/70 p-3 text-sm text-danger-foreground"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}

              <Input
                label="Cafe Name"
                required
                error={errors.name?.message}
                {...register('name')}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Select
                  label="Business Category"
                  required
                  options={BUSINESS_CATEGORIES}
                  error={errors.businessCategory?.message}
                  {...register('businessCategory')}
                />
                <Select
                  label="Operating Structure"
                  required
                  options={OPERATING_STRUCTURES}
                  error={errors.operatingStructure?.message}
                  {...register('operatingStructure')}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Select
                  label="Tax Mode"
                  required
                  options={TAX_MODES}
                  error={errors.taxMode?.message}
                  {...register('taxMode')}
                />
                <Input
                  label="GSTIN"
                  placeholder="29ABCDE1234F1Z5"
                  hint="Leave blank to clear GSTIN"
                  className="uppercase"
                  error={errors.gstin?.message}
                  {...register('gstin')}
                />
              </div>

              <Select
                label="Timezone"
                required
                options={TIMEZONE_OPTIONS}
                error={errors.timezone?.message}
                {...register('timezone')}
              />

              <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancelEdit}
                  disabled={updateMutation.isPending}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  Cancel
                </Button>
                <Button
                  type="submit"
                  isLoading={updateMutation.isPending}
                  disabled={updateMutation.isPending || !isDirty}
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  Save Changes
                </Button>
              </div>
            </form>
          ) : (
            <dl className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <DetailField
                label="Business Category"
                value={getEnumLabel(BUSINESS_CATEGORIES, cafe?.businessCategory)}
              />
              <DetailField
                label="Operating Structure"
                value={getEnumLabel(OPERATING_STRUCTURES, cafe?.operatingStructure)}
              />
              <DetailField label="Tax Mode" value={getEnumLabel(TAX_MODES, cafe?.taxMode)} />
              <DetailField label="GSTIN" value={cafe?.gstin || 'Not provided'} />
              <DetailField label="Timezone" value={cafe?.timezone} />
              <DetailField
                label="Branches / Staff"
                value={
                  cafe?._count
                    ? `${cafe._count.branches ?? 0} branch(es) • ${cafe._count.users ?? 0} user(s)`
                    : '—'
                }
              />
              <DetailField label="Created" value={formatDateTime(cafe?.createdAt)} />
              <DetailField label="Last Updated" value={formatDateTime(cafe?.updatedAt)} />
            </dl>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
