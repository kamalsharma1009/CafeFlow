import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CreditCard } from 'lucide-react';
import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  Select,
  SkeletonCard,
} from '../../../components/ui/index.js';
import { SUBSCRIPTION_PLANS, getEnumLabel } from '../../../constants/enums.js';
import { useAuth } from '../../../hooks/useAuth.js';
import { useToast } from '../../../hooks/useToast.js';
import { normalizeApiError } from '../../../utils/errorNormalizer.js';
import {
  getCurrentSubscriptionRequest,
  updateCurrentSubscriptionRequest,
} from '../services/subscriptionService.js';

/**
 * SaaS Billing & Subscription panel rendered inside SettingsPage.
 */
export function SubscriptionSection() {
  const { user } = useAuth();
  const isOwner = Boolean(user?.isOwner);
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [selectedPlan, setSelectedPlan] = useState('');

  const {
    data: subscription,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['subscription', 'current'],
    queryFn: getCurrentSubscriptionRequest,
  });

  const updateMutation = useMutation({
    mutationFn: (plan) => updateCurrentSubscriptionRequest({ plan }),
    onSuccess: async (updated) => {
      await queryClient.invalidateQueries({ queryKey: ['subscription', 'current'] });
      showToast({
        title: 'Subscription updated',
        description: `Switched to ${getEnumLabel(SUBSCRIPTION_PLANS, updated.plan)} plan.`,
        variant: 'success',
      });
      setSelectedPlan('');
    },
    onError: (err) => {
      showToast({
        title: 'Plan update failed',
        description: normalizeApiError(err).message,
        variant: 'error',
      });
    },
  });

  if (isLoading) return <SkeletonCard />;
  if (isError) {
    return (
      <ErrorState
        title="Unable to load subscription"
        message={error?.message}
        onRetry={() => refetch()}
      />
    );
  }

  const activePlan = selectedPlan || subscription?.plan || 'FREE_TRIAL';
  const features = Object.entries(subscription?.features || {});

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-brand" aria-hidden="true" />
            <CardTitle>Billing &amp; Subscription</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="primary">
              {getEnumLabel(SUBSCRIPTION_PLANS, subscription?.plan)}
            </Badge>
            <Badge variant={subscription?.status === 'ACTIVE' ? 'success' : 'accent'}>
              {subscription?.status || 'TRIALING'}
            </Badge>
          </div>
        </div>
        <CardDescription>
          Manage your CafeFlow plan limits and enabled SaaS entitlements.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-md border border-border bg-subtle/40 p-3">
            <p className="text-xs text-text-muted uppercase font-medium">Branch Limit</p>
            <p className="mt-1 text-lg font-semibold text-text-primary">
              {subscription?.maxBranches ?? 1} branch(es)
            </p>
          </div>
          <div className="rounded-md border border-border bg-subtle/40 p-3">
            <p className="text-xs text-text-muted uppercase font-medium">Staff User Limit</p>
            <p className="mt-1 text-lg font-semibold text-text-primary">
              {subscription?.maxUsers ?? 5} user(s)
            </p>
          </div>
        </div>

        {features.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {features.map(([key, enabled]) => (
              <Badge key={key} variant={enabled ? 'success' : 'neutral'}>
                {key}: {enabled ? 'Enabled' : 'Disabled'}
              </Badge>
            ))}
          </div>
        )}

        {isOwner && (
          <div className="flex flex-wrap items-end gap-3 border-t border-border pt-4">
            <div className="w-60">
              <Select
                label="Change Plan"
                options={SUBSCRIPTION_PLANS}
                value={activePlan}
                onChange={(e) => setSelectedPlan(e.target.value)}
              />
            </div>
            <Button
              disabled={updateMutation.isPending || activePlan === subscription?.plan}
              isLoading={updateMutation.isPending}
              onClick={() => updateMutation.mutate(activePlan)}
            >
              Update Plan
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
