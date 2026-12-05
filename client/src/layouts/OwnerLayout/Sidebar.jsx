import { Coffee } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import {
  ACTIVE_ADVANCED_ITEMS,
  PHASE1_NAV_ITEMS,
  UPCOMING_ADVANCED_ITEMS,
  UPCOMING_STANDARD_ITEMS,
} from '../../constants/navigation.js';
import { useUiMode } from '../../hooks/useUiMode.js';
import { cn } from '../../utils/cn.js';
import { Badge } from '../../components/ui/index.js';

function NavSectionLabel({ children }) {
  return (
    <p className="px-3 pb-1.5 pt-4 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
      {children}
    </p>
  );
}

/**
 * Shared navigation list used in both the desktop Sidebar and mobile drawer.
 */
export function SidebarNav({ onNavigate }) {
  const { isAdvancedMode } = useUiMode();

  return (
    <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-4">
      <NavSectionLabel>Core Workspace</NavSectionLabel>
      <ul className="space-y-1">
        {PHASE1_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.key}>
              <NavLink
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-brand text-brand-foreground'
                      : 'text-text-secondary hover:bg-subtle hover:text-text-primary'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>

      {UPCOMING_STANDARD_ITEMS.length > 0 && (
        <>
          <NavSectionLabel>Operations (Upcoming)</NavSectionLabel>
          <ul className="space-y-1">
            {UPCOMING_STANDARD_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.key}>
                  <NavLink
                    to={item.to}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center justify-between gap-2 rounded-md px-3 py-2 text-sm transition-colors',
                        isActive
                          ? 'bg-subtle text-text-primary font-medium'
                          : 'text-text-muted hover:bg-subtle/70 hover:text-text-secondary'
                      )
                    }
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <Badge variant="neutral" className="px-1.5 py-0 text-[10px]">
                      {item.phaseLabel}
                    </Badge>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {isAdvancedMode && (
        <>
          <NavSectionLabel>Advanced Operations</NavSectionLabel>
          <ul className="space-y-1">
            {ACTIVE_ADVANCED_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.key}>
                  <NavLink
                    to={item.to}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-brand text-brand-foreground'
                          : 'text-text-secondary hover:bg-subtle hover:text-text-primary'
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>

          {UPCOMING_ADVANCED_ITEMS.length > 0 && (
            <>
              <NavSectionLabel>Advanced Mode (Upcoming)</NavSectionLabel>
              <ul className="space-y-1">
                {UPCOMING_ADVANCED_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.key}>
                      <NavLink
                        to={item.to}
                        onClick={onNavigate}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center justify-between gap-2 rounded-md px-3 py-2 text-sm transition-colors',
                            isActive
                              ? 'bg-subtle text-text-primary font-medium'
                              : 'text-text-muted hover:bg-subtle/70 hover:text-text-secondary'
                          )
                        }
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        <Badge variant="accent" className="px-1.5 py-0 text-[10px]">
                          {item.phaseLabel}
                        </Badge>
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </>
      )}
    </nav>
  );
}

/**
 * Desktop persistent sidebar for authenticated owners/staff.
 */
export function Sidebar() {
  const { mode } = useUiMode();

  return (
    <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-border lg:bg-surface">
      <div className="flex h-16 items-center justify-between border-b border-border px-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-brand-foreground">
            <Coffee className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold text-text-primary">CafeFlow</p>
            <p className="text-[11px] text-text-muted capitalize">{mode} mode</p>
          </div>
        </div>
      </div>

      <SidebarNav />

      <div className="border-t border-border p-3">
        <div className="rounded-md bg-subtle/70 px-3 py-2.5 text-xs text-text-secondary">
          <p className="font-medium text-text-primary">Phase 1 Foundation</p>
          <p className="mt-0.5 text-[11px] text-text-muted">
            Modules labeled Phase 2+ are previews and not active yet.
          </p>
        </div>
      </div>
    </aside>
  );
}
