import { Check } from 'lucide-react';
import { cn } from '../../../utils/cn.js';

/**
 * Accessible multi-step progress indicator for onboarding.
 */
export function StepIndicator({ steps, currentStep, onStepClick }) {
  return (
    <nav aria-label="Registration steps" className="mb-6">
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {steps.map((step, index) => {
          const isCompleted = index < currentStep;
          const isCurrent = index === currentStep;
          const canNavigateBack = isCompleted && typeof onStepClick === 'function';

          return (
            <li key={step.id}>
              <button
                type="button"
                disabled={!canNavigateBack}
                onClick={() => canNavigateBack && onStepClick(index)}
                aria-current={isCurrent ? 'step' : undefined}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors',
                  isCurrent
                    ? 'border-brand bg-brand-soft/60 text-text-primary'
                    : isCompleted
                      ? 'border-border bg-surface text-text-primary hover:bg-subtle cursor-pointer'
                      : 'border-border bg-subtle/40 text-text-muted cursor-default'
                )}
              >
                <span
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                    isCurrent
                      ? 'bg-brand text-brand-foreground'
                      : isCompleted
                        ? 'bg-success text-white'
                        : 'bg-subtle text-text-muted border border-border'
                  )}
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : index + 1}
                </span>
                <span className="min-w-0 truncate text-xs font-medium">{step.title}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
