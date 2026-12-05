import { LogOut, ShieldOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ThemeToggle,
} from '../../../components/ui/index.js';
import { useAuth } from '../../../hooks/useAuth.js';
import { useUiMode } from '../../../hooks/useUiMode.js';
import { SubscriptionSection } from '../components/SubscriptionSection.jsx';

/**
 * Workspace settings page for UI mode (Simple / Advanced), theme, and session controls.
 */
export function SettingsPage() {
  const { user, logout, logoutAll } = useAuth();
  const { mode, setMode } = useUiMode();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const handleLogoutAll = async () => {
    await logoutAll();
    navigate('/login', { replace: true });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
          Workspace Settings
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Configure workspace complexity mode, appearance, and active authentication sessions.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle>Operating Interface Mode</CardTitle>
            <Badge variant="primary" className="capitalize">
              {mode} Mode
            </Badge>
          </div>
          <CardDescription>
            CafeFlow adapts between Simple Mode (streamlined single-outlet view) and Advanced
            Mode (multi-branch, inventory, recipes, and finance modules) in one application.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button
            variant={mode === 'simple' ? 'primary' : 'outline'}
            onClick={() => setMode('simple')}
          >
            Simple Mode
          </Button>
          <Button
            variant={mode === 'advanced' ? 'primary' : 'outline'}
            onClick={() => setMode('advanced')}
          >
            Advanced Mode
          </Button>
        </CardContent>
      </Card>

      <SubscriptionSection />

      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Switch between warm cream light mode and dark mode.</CardDescription>
        </CardHeader>
        <CardContent>
          <ThemeToggle />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Account &amp; Sessions</CardTitle>
          <CardDescription>
            Signed in as {user?.email || 'authenticated user'}.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={handleLogout}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Log out current device
          </Button>
          <Button variant="danger" onClick={handleLogoutAll}>
            <ShieldOff className="h-4 w-4" aria-hidden="true" />
            Log out all devices
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
