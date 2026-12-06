import { EmptyState } from './EmptyState.jsx';
import { Skeleton } from './Skeleton.jsx';
import { cn } from '../../utils/cn.js';

/**
 * Consistent wrapper for Recharts visualizations with loading and empty states.
 */
export function ChartContainer({
  title,
  subtitle,
  action,
  isLoading = false,
  isEmpty = false,
  emptyTitle = 'No chart data',
  emptyDescription = 'Data will appear here once transactions are recorded.',
  heightClass = 'h-64',
  children,
  className,
}) {
  return (
    <div className={cn('rounded-xl border border-border bg-surface p-5 shadow-card', className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-text-secondary">{subtitle}</p>}
        </div>
        {action}
      </div>

      {isLoading ? (
        <Skeleton className={cn('w-full rounded-lg', heightClass)} />
      ) : isEmpty ? (
        <div className={cn('flex items-center justify-center', heightClass)}>
          <EmptyState title={emptyTitle} description={emptyDescription} />
        </div>
      ) : (
        <div className={cn('w-full', heightClass)}>{children}</div>
      )}
    </div>
  );
}
