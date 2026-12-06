import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  ChefHat,
  IndianRupee,
  QrCode,
  Settings,
  ShoppingBag,
  Store,
  UtensilsCrossed,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  PageHeader,
  StatCard,
} from '../components/ui/index.js';
import { useAuth } from '../hooks/useAuth.js';
import { useBranch } from '../hooks/useBranch.js';
import { useUiMode } from '../hooks/useUiMode.js';
import { getDashboardSummaryRequest } from '../modules/reports/services/analyticsService.js';
import { formatCurrency } from '../utils/formatters.js';

/**
 * Authenticated Hospitality Command Center (`/app`).
 * Combines live daily KPIs with fast operational launch tiles and workspace setup links.
 */
export function AppHomePage() {
  const { user } = useAuth();
  const { currentCafe, currentBranch } = useBranch();
  const { mode } = useUiMode();

  const today = new Date().toISOString().slice(0, 10);
  const branchId = currentBranch?.id;

  const { data: summary } = useQuery({
    queryKey: ['dashboard-summary', { branchId, date: today }],
    queryFn: async () => (await getDashboardSummaryRequest({ branchId, date: today })) ?? null,
    retry: false,
  });

  const quickActions = [
    {
      title: 'POS Billing Terminal',
      desc: 'Take dine-in, takeaway, or delivery orders & split payments.',
      to: '/app/pos',
      icon: ShoppingBag,
      tone: 'bg-brand text-brand-foreground',
    },
    {
      title: 'Kitchen Display (KDS)',
      desc: 'Track live FIFO tickets and advance preparation status.',
      to: '/app/kitchen',
      icon: ChefHat,
      tone: 'bg-accent text-accent-foreground',
    },
    {
      title: 'Tables & QR Ordering',
      desc: 'Manage floor tables and printable 256-bit guest QR codes.',
      to: '/app/tables',
      icon: QrCode,
      tone: 'bg-brand-soft text-brand dark:text-text-primary',
    },
    {
      title: 'Menu & Products',
      desc: 'Update dishes, variants, add-ons, and live item availability.',
      to: '/app/menu',
      icon: UtensilsCrossed,
      tone: 'bg-subtle text-text-primary',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.fullName || 'Owner'}`}
        description={`Hospitality command center for ${currentCafe?.name || 'your cafe'}${
          currentBranch?.name ? ` · ${currentBranch.name}` : ''
        }.`}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="primary" className="capitalize">
              {mode} mode
            </Badge>
            {currentBranch && <Badge variant="accent">{currentBranch.name}</Badge>}
            <Link to="/app/pos">
              <Button size="sm">
                Open POS <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        }
      />

      {/* Live Daily Snapshot */}
      {summary && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Today's Orders"
            value={summary.totalOrders}
            hint={`${summary.activeOrders} active • ${summary.completedOrders} completed`}
            icon={ShoppingBag}
          />
          <StatCard
            label="Today's Revenue"
            value={formatCurrency(summary.grossRevenue)}
            hint={`Collected: ${formatCurrency(summary.collectedPayments)}`}
            icon={IndianRupee}
            tone="accent"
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
            hint="Configured for dine-in & QR"
            icon={Store}
            tone="info"
          />
        </div>
      )}

      {/* Daily Operations Launchpad */}
      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-text-muted">
          Daily Operations
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="group flex flex-col justify-between rounded-xl border border-border bg-surface p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-brand/50"
              >
                <div>
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-lg ${item.tone}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-text-primary">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-text-secondary">{item.desc}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand group-hover:underline dark:text-accent">
                  Open <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Business Setup & Administration */}
      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-text-muted">
          Business Setup &amp; Administration
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <Store className="h-5 w-5 text-brand" aria-hidden="true" />
                <CardTitle>Cafe Profile</CardTitle>
              </div>
              <CardDescription>
                Review and update business category, GSTIN, tax mode, and timezone.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link to="/app/cafe">
                <Button variant="outline" className="w-full justify-between">
                  Manage Cafe Profile
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <Building2 className="h-5 w-5 text-brand" aria-hidden="true" />
                <CardTitle>Branch Network</CardTitle>
              </div>
              <CardDescription>
                View active outlets, inspect branch details, or add a new branch location.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link to="/app/branches">
                <Button variant="outline" className="w-full justify-between">
                  Manage Branches
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <Settings className="h-5 w-5 text-brand" aria-hidden="true" />
                <CardTitle>Workspace Settings</CardTitle>
              </div>
              <CardDescription>
                Switch between Simple and Advanced mode or manage active sessions.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link to="/app/settings">
                <Button variant="outline" className="w-full justify-between">
                  Open Settings
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
