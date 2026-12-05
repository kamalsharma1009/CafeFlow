import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import { useToast } from '../../hooks/useToast.js';
import { cn } from '../../utils/cn.js';

const TOAST_STYLES = {
  success: {
    icon: CheckCircle2,
    border: 'border-success/40',
    iconClass: 'text-success',
  },
  error: {
    icon: AlertCircle,
    border: 'border-danger/40',
    iconClass: 'text-danger',
  },
  warning: {
    icon: TriangleAlert,
    border: 'border-warning/40',
    iconClass: 'text-warning',
  },
  info: {
    icon: Info,
    border: 'border-info/40',
    iconClass: 'text-info',
  },
};

/**
 * Global toast notification viewport rendered at the root of the app.
 */
export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const config = TOAST_STYLES[toast.variant] || TOAST_STYLES.info;
        const Icon = config.icon;
        return (
          <div
            key={toast.id}
            role="status"
            className={cn(
              'flex items-start gap-3 rounded-lg border bg-surface p-4 shadow-popover',
              config.border
            )}
          >
            <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', config.iconClass)} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              {toast.title && (
                <p className="text-sm font-semibold text-text-primary">{toast.title}</p>
              )}
              {toast.description && (
                <p className="mt-0.5 text-xs text-text-secondary">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-1 text-text-muted hover:bg-subtle hover:text-text-primary"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
