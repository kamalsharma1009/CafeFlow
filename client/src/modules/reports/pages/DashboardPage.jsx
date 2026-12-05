import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Armchair,
  ArrowRight,
  IndianRupee,
  RefreshCw,
  ShoppingBag,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorState,
  Input,
  SkeletonCard,
} from '../../../components/ui/index.js';
import { useBranch } from '../../../hooks/useBranch.js';
import { formatCurrency } from '../../../utils/formatters.js';
import { getDashboardSummaryRequest } from '../services/analyticsService.js';

function KpiCard({ title, value, subtitle, icon: Icon, badgeVariant = 'primary' }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xs font-medium uppercase tracking-wide text-text-secondary">
            {title}
          </CardTitle>
          {Icon && (
            <Badge variant={badgeVariant} className="p-1.5 rounded-md">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-2">
        <p className="text-2xl font-semibold text-text-primary">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-text-secondary">{subtitle}</p>}
      </CardContent>
    </Card>
  );
}

/**
 * Live Dashboard Analytics page (`/app/dashboard`) powered by GET /dashboard/summary.
 */
export function DashboardPage() {
  const { currentBranch } = useBranch();
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const branchId = currentBranch?.id;

  const {
    data: summary,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['dashboard-summary', { branchId, date }],
    queryFn: () => getDashboardSummaryRequest({ branchId, date }),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
              Dashboard Analytics
            </h1>
            {isFetching && !isLoading && (
              <span className="inline-flex items-center gap-1 text-xs text-text-muted">
                <RefreshCw className="h-3 w-3 animate-spin" aria-hidden="true" />
                Refreshing
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-text-secondary">
            Daily operational KPIs{currentBranch ? ` for ${currentBranch.name}` : ''}.
          </p>
        </div>

        <div className="flex items-end gap-2">
          <Input
            label="Summary Date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <Button variant="outline" onClick={() => refetch()}>
            Refresh
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : isError ? (
        <ErrorState
          title="Unable to load dashboard summary"
          message={error?.message}
          onRetry={() => refetch()}
        />
      ) : summary ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <KpiCard
              title="Total Orders"
              value={summary.totalOrders}
              subtitle={`${summary.activeOrders} active • ${summary.completedOrders} completed`}
              icon={ShoppingBag}
            />
            <KpiCard
              title="Gross Revenue"
              value={formatCurrency(summary.grossRevenue)}
              subtitle={`${summary.cancelledOrRejectedOrders} cancelled/rejected`}
              icon={IndianRupee}
              badgeVariant="accent"
            />
            <KpiCard
              title="Collected Payments"
              value={formatCurrency(summary.collectedPayments)}
              subtitle={`Date: ${summary.date}`}
              icon={IndianRupee}
              badgeVariant="success"
            />
            <KpiCard
              title="Low-Stock Alerts"
              value={summary.lowStockIngredientsCount}
              subtitle="Ingredients at or below reorder"
              icon={AlertTriangle}
              badgeVariant={summary.lowStockIngredientsCount > 0 ? 'danger' : 'success'}
            />
            <KpiCard
              title="Active Tables"
              value={summary.activeTablesCount}
              subtitle="Configured floor tables"
              icon={Armchair}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Counter Billing</CardTitle>
              </CardHeader>
              <CardContent>
                <Link to="/app/pos">
                  <Button variant="outline" className="w-full justify-between">
                    Open POS Terminal <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Kitchen Queue</CardTitle>
              </CardHeader>
              <CardContent>
                <Link to="/app/kitchen">
                  <Button variant="outline" className="w-full justify-between">
                    Open KDS Board <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Sales &amp; GST Invoices</CardTitle>
              </CardHeader>
              <CardContent>
                <Link to="/app/reports">
                  <Button variant="outline" className="w-full justify-between">
                    View Reports &amp; Invoices <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}
