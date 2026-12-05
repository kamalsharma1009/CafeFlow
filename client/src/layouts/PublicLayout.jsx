import { Coffee } from 'lucide-react';
import { Link, Outlet } from 'react-router-dom';
import { ThemeToggle } from '../components/ui/index.js';

/**
 * Public shell used for login, cafe onboarding, and password status routes.
 */
export function PublicLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-canvas text-text-primary">
      <header className="border-b border-border bg-surface/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/login" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-brand-foreground">
              <Coffee className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="block text-base font-semibold tracking-tight text-text-primary">
                CafeFlow
              </span>
              <span className="block text-[11px] text-text-secondary">
                Hospitality Operations SaaS
              </span>
            </div>
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-6 lg:py-12">
        <Outlet />
      </main>

      <footer className="border-t border-border bg-surface py-4 text-center text-xs text-text-muted">
        CafeFlow • Multi-Tenant Cafe &amp; Restaurant Platform
      </footer>
    </div>
  );
}
