import { cn } from '../../utils/cn.js';

/**
 * Clean segmented or underline tabs.
 */
export function Tabs({ tabs, activeTab, onChange, variant = 'underline', className }) {
  if (variant === 'pills') {
    return (
      <div
        className={cn('inline-flex flex-wrap gap-1 rounded-lg border border-border bg-subtle/60 p-1', className)}
        role="tablist"
      >
        {tabs.map((tab) => {
          const isActive = tab.value === activeTab;
          const Icon = tab.icon;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(tab.value)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors',
                isActive
                  ? 'bg-surface text-text-primary shadow-card'
                  : 'text-text-secondary hover:text-text-primary'
              )}
            >
              {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="rounded bg-subtle px-1.5 py-0.5 text-[10px] tabular-nums text-text-secondary">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className={cn('flex flex-wrap gap-1 border-b border-border', className)} role="tablist">
      {tabs.map((tab) => {
        const isActive = tab.value === activeTab;
        const Icon = tab.icon;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.value)}
            className={cn(
              '-mb-px inline-flex items-center gap-2 border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors',
              isActive
                ? 'border-brand text-brand dark:border-accent dark:text-accent'
                : 'border-transparent text-text-secondary hover:border-border-strong hover:text-text-primary'
            )}
          >
            {Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span className="rounded-md bg-subtle px-1.5 py-0.5 text-xs tabular-nums text-text-secondary">
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
