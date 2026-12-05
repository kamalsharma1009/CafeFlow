import { useEffect } from 'react';
import { Coffee, X } from 'lucide-react';
import { useUiMode } from '../../hooks/useUiMode.js';
import { SidebarNav } from './Sidebar.jsx';

/**
 * Slide-over mobile navigation drawer for small/tablet viewports.
 */
export function MobileNavigation({ open, onClose }) {
  const { mode } = useUiMode();

  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-border bg-surface shadow-popover">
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
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-md p-1.5 text-text-muted hover:bg-subtle hover:text-text-primary"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <SidebarNav onNavigate={onClose} />
      </div>
    </div>
  );
}
