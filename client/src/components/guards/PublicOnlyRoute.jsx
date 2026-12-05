import { Loader2 } from 'lucide-react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';

/**
 * Prevents authenticated users from accessing public auth pages (/login, /register).
 */
export function PublicOnlyRoute() {
  const { isAuthenticated, isInitializing } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return (
      <div
        role="status"
        aria-label="Loading"
        className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas text-text-primary"
      >
        <Loader2 className="h-8 w-8 animate-spin text-brand" aria-hidden="true" />
        <p className="text-sm font-medium text-text-secondary">Loading CafeFlow...</p>
      </div>
    );
  }

  if (isAuthenticated) {
    const target = location.state?.from?.pathname || '/app';
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}
