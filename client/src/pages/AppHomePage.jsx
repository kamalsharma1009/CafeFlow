import { ArrowRight, Building2, Settings, Store } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { useBranch } from '../hooks/useBranch.js';
import { useUiMode } from '../hooks/useUiMode.js';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/index.js';

/**
 * Phase 1 authenticated landing page inside OwnerLayout.
 * Provides quick navigation to active Phase 1 configuration workflows without
 * displaying fake Phase 2+ analytics.
 */
export function AppHomePage() {
  const { user } = useAuth();
  const { currentCafe, currentBranch } = useBranch();
  const { mode } = useUiMode();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
            Welcome, {user?.fullName || 'Owner'}
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Manage your cafe profile, branches, and workspace preferences for{' '}
            <span className="font-medium text-text-primary">{currentCafe?.name || 'your cafe'}</span>.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="primary" className="capitalize">
            {mode} mode
          </Badge>
          {currentBranch && <Badge variant="accent">{currentBranch.name}</Badge>}
        </div>
      </div>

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

      <Card>
        <CardHeader>
          <CardTitle>Phase 1 Scope Notice</CardTitle>
          <CardDescription>
            Operational modules such as Dashboard Analytics, Menu, POS Billing, Orders, Tables &amp;
            QR, Recipes, and Inventory are scheduled for Phases 2–6 and appear in the sidebar as
            upcoming previews.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
