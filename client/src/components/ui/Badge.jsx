import { cn } from '../../utils/cn.js';

const BADGE_VARIANTS = {
  neutral: 'bg-subtle text-text-secondary border-border',
  primary: 'bg-brand-soft text-brand border-transparent',
  accent: 'bg-accent-soft text-accent border-transparent',
  success: 'bg-success-soft text-success-foreground border-transparent',
  warning: 'bg-warning-soft text-warning-foreground border-transparent',
  danger: 'bg-danger-soft text-danger-foreground border-transparent',
  info: 'bg-info-soft text-info-foreground border-transparent',
};

/**
 * Compact semantic status badge.
 */
export function Badge({ variant = 'neutral', className, children, ...props }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral,
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
