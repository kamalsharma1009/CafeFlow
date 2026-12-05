import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn.js';

const VARIANT_CLASSES = {
  primary: 'bg-brand text-brand-foreground hover:bg-brand-hover border-transparent',
  secondary: 'bg-accent text-accent-foreground hover:bg-accent-hover border-transparent',
  outline: 'bg-surface text-text-primary border-border hover:bg-subtle',
  ghost: 'bg-transparent text-text-primary border-transparent hover:bg-subtle',
  danger: 'bg-danger text-white hover:opacity-90 border-transparent',
};

const SIZE_CLASSES = {
  sm: 'h-8 px-3 text-xs rounded-md',
  md: 'h-10 px-4 text-sm rounded-md',
  lg: 'h-11 px-5 text-sm rounded-lg',
};

/**
 * Reusable accessible button supporting variants, sizes, and loading states.
 */
export function Button({
  type = 'button',
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  className,
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium border transition-colors',
        'disabled:opacity-55 disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        className
      )}
      {...props}
    >
      {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
