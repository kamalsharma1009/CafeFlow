import { cn } from '../../utils/cn.js';

/**
 * Operational KPI metric card with tabular numerals.
 */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'default',
  className,
}) {
  const iconTones = {
    default: 'bg-brand-soft text-brand dark:text-accent',
    accent: 'bg-accent-soft text-accent-hover dark:text-accent',
    success: 'bg-success-soft text-success-foreground',
    warning: 'bg-warning-soft text-warning-foreground',
    danger: 'bg-danger-soft text-danger-foreground',
    info: 'bg-info-soft text-info-foreground',
  };

  return (
    <div
      className={cn(
        'rounded-xl border border-border bg-surface p-4 shadow-card transition-colors',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-text-secondary">{label}</p>
          <p className="mt-1.5 truncate text-2xl font-bold tracking-tight tabular-nums text-text-primary">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
              iconTones[tone] || iconTones.default
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
        )}
      </div>
      {hint && <p className="mt-2 text-xs text-text-muted">{hint}</p>}
    </div>
  );
}
