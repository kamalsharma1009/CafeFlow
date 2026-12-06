import { useState } from 'react';
import { Coffee, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { NAV_GROUPS } from '../../constants/navigation.js';
import { useUiMode } from '../../hooks/useUiMode.js';
import { cn } from '../../utils/cn.js';

function NavSectionLabel({ children, collapsed }) {
  if (collapsed) {
    return <div className="my-2 border-t border-border/70" />;
  }
  return (
    <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-text-muted first:pt-1">
      {children}
    </p>
  );
}

/**
 * Shared grouped navigation list for desktop sidebar and mobile drawer.
 */
export function SidebarNav({ onNavigate, collapsed = false }) {
  const { isAdvancedMode } = useUiMode();

  return (
    <nav className="flex-1 overflow-y-auto px-2.5 py-3" aria-label="Main navigation">
      {NAV_GROUPS.map((group) => {
        const visibleItems = group.items.filter((item) => !item.advanced || isAdvancedMode);
        if (visibleItems.length === 0) return null;

        return (
          <div key={group.id}>
            <NavSectionLabel collapsed={collapsed}>{group.label}</NavSectionLabel>
            <ul className="space-y-0.5">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.key}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                          collapsed && 'justify-center px-2',
                          isActive
                            ? 'bg-brand text-brand-foreground shadow-card'
                            : 'text-text-secondary hover:bg-subtle hover:text-text-primary'
                        )
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

/**
 * Desktop persistent collapsible sidebar for authenticated owners/staff.
 */
export function Sidebar() {
  const { mode, toggleMode } = useUiMode();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        'hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:shrink-0 lg:flex-col lg:border-r lg:border-border lg:bg-surface transition-[width] duration-200',
        collapsed ? 'lg:w-[72px]' : 'lg:w-64'
      )}
    >
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-border px-3',
          collapsed ? 'justify-center' : 'justify-between px-4'
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand text-brand-foreground">
            <Coffee className="h-5 w-5" aria-hidden="true" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-text-primary">CafeFlow</p>
              <p className="truncate text-[11px] text-text-muted capitalize">{mode} mode</p>
            </div>
          )}
        </div>

        {!collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="rounded-md p-1.5 text-text-muted hover:bg-subtle hover:text-text-primary"
          >
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {collapsed && (
        <div className="flex justify-center border-b border-border py-2">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="rounded-md p-1.5 text-text-muted hover:bg-subtle hover:text-text-primary"
          >
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <SidebarNav collapsed={collapsed} />

      {!collapsed && (
        <div className="shrink-0 border-t border-border p-3">
          <div className="rounded-lg border border-border bg-ivory px-3 py-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-text-primary capitalize">{mode} Mode</span>
              <button
                type="button"
                onClick={toggleMode}
                aria-label="Toggle workspace mode"
                className="text-[11px] font-semibold text-brand hover:underline dark:text-accent"
              >
                Switch
              </button>
            </div>
            <p className="mt-0.5 text-[11px] text-text-muted">
              {mode === 'simple'
                ? 'Enable Advanced for Inventory, Recipes & Finance'
                : 'Showing full operations & accounting suite'}
            </p>
          </div>
        </div>
      )}
    </aside>
  );
}
