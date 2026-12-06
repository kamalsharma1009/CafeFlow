import { Menu } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { ThemeToggle } from '../../components/ui/index.js';
import { ROUTE_TITLES } from '../../constants/navigation.js';
import { useBranch } from '../../hooks/useBranch.js';
import { BranchSwitcher } from './BranchSwitcher.jsx';
import { UserMenu } from './UserMenu.jsx';

/**
 * Authenticated application top bar showing mobile drawer toggle, active section,
 * cafe/branch context, theme toggle, and user menu.
 */
export function Header({ onOpenMobileNav }) {
  const { currentCafe, currentBranch } = useBranch();
  const location = useLocation();
  const pageTitle = ROUTE_TITLES[location.pathname] || currentCafe?.name || 'Cafe Workspace';

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-surface/95 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-text-primary hover:bg-subtle lg:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-text-primary">{pageTitle}</p>
          <p className="truncate text-xs text-text-secondary">
            {currentCafe?.name || 'CafeFlow'}
            {currentBranch?.name ? ` · ${currentBranch.name}` : ''}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <BranchSwitcher />
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  );
}
