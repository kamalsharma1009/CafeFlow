import { Search, X } from 'lucide-react';
import { cn } from '../../utils/cn.js';

/**
 * Search input with leading icon and clear action.
 */
export function SearchInput({
  value,
  onChange,
  placeholder = 'Search...',
  className,
  ...props
}) {
  return (
    <div className={cn('relative flex items-center', className)}>
      <Search
        className="pointer-events-none absolute left-3 h-4 w-4 text-text-muted"
        aria-hidden="true"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        className="h-9 w-full rounded-lg border border-border bg-surface pl-9 pr-8 text-sm text-text-primary placeholder:text-text-muted focus:border-brand focus:outline-none"
        {...props}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange?.('')}
          aria-label="Clear search"
          className="absolute right-2 rounded p-0.5 text-text-muted hover:bg-subtle hover:text-text-primary"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
