import { cn } from '../../../utils/cn.js';

const FOOD_TYPE_META = {
  VEG: {
    label: 'Veg',
    boxClass: 'border-success text-success',
    dotClass: 'bg-success',
  },
  NON_VEG: {
    label: 'Non-Veg',
    boxClass: 'border-danger text-danger',
    dotClass: 'bg-danger',
  },
  EGG: {
    label: 'Egg',
    boxClass: 'border-warning text-warning',
    dotClass: 'bg-warning',
  },
  VEGAN: {
    label: 'Vegan',
    boxClass: 'border-brand text-brand',
    dotClass: 'bg-brand',
  },
};

/**
 * Indian hospitality dietary indicator badge (Veg, Non-Veg, Egg, Vegan).
 */
export function FoodTypeBadge({ foodType = 'VEG', showLabel = true, className }) {
  const meta = FOOD_TYPE_META[foodType] || FOOD_TYPE_META.VEG;

  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs font-medium', className)}>
      <span
        aria-hidden="true"
        className={cn(
          'inline-flex h-3.5 w-3.5 items-center justify-center rounded-[3px] border',
          meta.boxClass
        )}
      >
        <span className={cn('h-1.5 w-1.5 rounded-full', meta.dotClass)} />
      </span>
      {showLabel && <span className="text-text-secondary">{meta.label}</span>}
    </span>
  );
}
