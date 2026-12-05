import { AlertTriangle, RotateCw } from 'lucide-react';
import { cn } from '../../utils/cn.js';
import { Button } from './Button.jsx';

/**
 * Standard error-state panel with optional retry action.
 */
export function ErrorState({
  title = 'Something went wrong',
  message = 'Unable to load this data right now. Please try again.',
  onRetry,
  isRetrying = false,
  className,
}) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-lg border border-danger/30 bg-danger-soft/40 px-6 py-10 text-center',
        className
      )}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-danger-soft text-danger">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="mt-3 text-base font-semibold text-text-primary">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-text-secondary">{message}</p>
      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          isLoading={isRetrying}
          className="mt-4"
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </Button>
      )}
    </div>
  );
}
