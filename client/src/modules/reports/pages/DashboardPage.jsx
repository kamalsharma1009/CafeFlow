import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Armchair,
  ArrowRight,
  ChefHat,
  IndianRupee,
  RefreshCw,
  ShoppingBag,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ChartContainer,
  ErrorState,
  Input,
  PageHeader,
  SkeletonCard,
  StatCard,
} from '../../../components/ui/index.js';
import { useBranch } from '../../../hooks/useBranch.js';
import { formatCurrency } from '../../../utils/formatters.js';
import {
  getDashboardSummaryRequest,
  getSalesReportRequest,
  getTopProductsReportRequest,
} from '../services/analyticsService.js';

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

  const { data: salesReport, isLoading: isSalesLoading } = useQuery({
    queryKey: ['dashboard-sales', { branchId, date }],
    queryFn: async () => (await getSalesReportRequest({ branchId, from: date, to: date })) ?? null,
  });

  const { data: topProducts = [], isLoading: isTopLoading } = useQuery({
    queryKey: ['dashboard-top-products', { branchId, date }],
    queryFn: async () =>
      (await getTopProductsReportRequest({ branchId, from: date, to: date, limit: 5 })) ?? [],
  });

  const channelData = Object.entries(salesReport?.bySource || {}).map(([name, value]) => ({
    name,
    amount: Number(value || 0),
  }));

  const paymentData = Object.entries(salesReport?.byPaymentMethod || {}).map(([name, value]) => ({
    name,
    amount: Number(value || 0),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard Analytics"
        description={`Daily operational KPIs${currentBranch ? ` for ${currentBranch.name}` : ''}.`}
        breadcrumbs={[{ label: 'Workspace', to: '/app' }, { label: 'Dashboard' }]}
        actions={
          <div className="flex flex-wrap items-end gap-2">
            <Input
              label="Summary Date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <Button variant="outline" onClick={() => refetch()}>
              <RefreshCw
                className={`h-4 w-4 ${isFetching && !isLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <SkeletonCard />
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
            <StatCard
              label="Total Orders"
              value={summary.totalOrders}
              hint={`${summary.activeOrders} active • ${summary.completedOrders} completed`}
              icon={ShoppingBag}
            />
            <StatCard
              label="Gross Revenue"
              value={formatCurrency(summary.grossRevenue)}
              hint={`${summary.cancelledOrRejectedOrders} cancelled/rejected`}
              icon={IndianRupee}
              tone="accent"
            />
            <StatCard
              label="Collected Payments"
              value={formatCurrency(summary.collectedPayments)}
              hint={`Date: ${summary.date}`}
              icon={IndianRupee}
              tone="success"
            />
            <StatCard
              label="Low-Stock Alerts"
              value={summary.lowStockIngredientsCount}
              hint="Ingredients at or below reorder"
              icon={AlertTriangle}
              tone={summary.lowStockIngredientsCount > 0 ? 'danger' : 'success'}
            />
            <StatCard
              label="Active Tables"
              value={summary.activeTablesCount}
              hint="Configured floor tables"
              icon={Armchair}
              tone="info"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <ChartContainer
              title="Revenue by Order Channel"
              subtitle={`POS, QR & Online sales on ${date}`}
              isLoading={isSalesLoading}
              isEmpty={channelData.length === 0}
              emptyTitle="No channel sales yet"
              emptyDescription="Orders placed on this date will appear here."
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={channelData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} />
                  <YAxis tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} />
                  <Tooltip
                    formatter={(val) => [formatCurrency(val), 'Revenue']}
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-default)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="amount" fill="var(--brand-primary)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>

            <ChartContainer
              title="Payments by Method"
              subtitle="Cash, UPI, Card & Online collections"
              isLoading={isSalesLoading}
              isEmpty={paymentData.length === 0}
              emptyTitle="No payments collected"
              emptyDescription="Settled payments for this date will appear here."
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={paymentData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} />
                  <YAxis tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} />
                  <Tooltip
                    formatter={(val) => [formatCurrency(val), 'Collected']}
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-default)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="amount" fill="var(--brand-accent)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle>Top-Selling Items ({date})</CardTitle>
                <Link
                  to="/app/reports"
                  className="text-xs font-semibold text-brand hover:underline dark:text-accent"
                >
                  Full Report →
                </Link>
              </CardHeader>
              <CardContent>
                {isTopLoading ? (
                  <SkeletonCard />
                ) : topProducts.length === 0 ? (
                  <p className="py-6 text-center text-sm text-text-muted">
                    No items sold on {date} yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-border">
                    {topProducts.map((p, idx) => (
                      <li
                        key={p.productId}
                        className="flex items-center justify-between py-2.5 text-sm"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-subtle text-xs font-bold tabular-nums text-text-secondary">
                            {idx + 1}
                          </span>
                          <span className="truncate font-medium text-text-primary">
                            {p.productName}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 shrink-0 tabular-nums">
                          <span className="text-xs text-text-secondary">
                            {p.quantitySold} sold
                          </span>
                          <span className="font-semibold text-text-primary">
                            {formatCurrency(p.revenue)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Quick Operations</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <Link to="/app/pos" className="block">
                  <Button variant="primary" className="w-full justify-between">
                    <span className="inline-flex items-center gap-2">
                      <ShoppingBag className="h-4 w-4" /> Open POS Terminal
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/app/kitchen" className="block">
                  <Button variant="outline" className="w-full justify-between">
                    <span className="inline-flex items-center gap-2">
                      <ChefHat className="h-4 w-4" /> Open KDS Board
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/app/reports" className="block">
                  <Button variant="outline" className="w-full justify-between">
                    <span className="inline-flex items-center gap-2">
                      <IndianRupee className="h-4 w-4" /> Reports &amp; GST Invoices
                    </span>
                    <ArrowRight className="h-4 w-4" />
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
