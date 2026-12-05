import { Loader2 } from 'lucide-react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { Button, ErrorState } from '../ui/index.js';

/**
 * Protects authenticated routes.
 * - Waits for startup refresh initialization before rendering or redirecting.
 * - Surfaces temporary startup network failures with a retry action instead of
 *   misclassifying them as expired sessions.
 * - Preserves intended destination when redirecting unauthenticated users to /login.
 */
export function ProtectedRoute() {
  const { isAuthenticated, isInitializing, initNetworkError, retryInitialization } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return (
      <div
        role="status"
        aria-label="Restoring session"
        className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas text-text-primary"
      >
        <Loader2 className="h-8 w-8 animate-spin text-brand" aria-hidden="true" />
        <p className="text-sm font-medium text-text-secondary">Checking your session...</p>
      </div>
    );
  }

  if (!isAuthenticated && initNetworkError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
        <div className="w-full max-w-md space-y-4">
          <ErrorState
            title="Unable to verify session"
            message={initNetworkError}
            onRetry={retryInitialization}
          />
          <div className="text-center">
            <Link to="/login" state={{ from: location }}>
              <Button variant="ghost" size="sm">
                Continue to Sign In
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
