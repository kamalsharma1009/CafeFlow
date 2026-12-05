import { Building2, Check, ChevronDown } from 'lucide-react';
import { useBranch } from '../../hooks/useBranch.js';
import { Dropdown, DropdownItem } from '../../components/ui/index.js';

/**
 * Header branch selector backed by BranchContext.
 * Note: In Phase 1, switching updates local UI viewing context; backend session
 * authorization remains tied to the authenticated user & cafe context.
 */
export function BranchSwitcher() {
  const { currentBranch, branches, selectBranch } = useBranch();

  if (!currentBranch) {
    return null;
  }

  if (branches.length <= 1) {
    return (
      <div
        title="Current branch"
        className="hidden sm:inline-flex items-center gap-2 rounded-md border border-border bg-subtle/60 px-3 py-1.5 text-xs font-medium text-text-primary"
      >
        <Building2 className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
        <span className="max-w-[140px] truncate">{currentBranch.name}</span>
      </div>
    );
  }

  return (
    <Dropdown
      align="left"
      trigger={
        <button
          type="button"
          aria-label="Switch branch view"
          className="inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-subtle transition-colors"
        >
          <Building2 className="h-3.5 w-3.5 text-brand shrink-0" aria-hidden="true" />
          <span className="max-w-[130px] truncate">{currentBranch.name}</span>
          <ChevronDown className="h-3.5 w-3.5 text-text-muted shrink-0" aria-hidden="true" />
        </button>
      }
    >
      <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
        Select Branch View
      </div>
      {branches.map((branch) => {
        const isSelected = branch.id === currentBranch.id;
        return (
          <DropdownItem
            key={branch.id}
            onClick={() => selectBranch(branch.id)}
            className="justify-between"
          >
            <span className="truncate">
              {branch.name} {branch.code ? `(${branch.code})` : ''}
            </span>
            {isSelected && <Check className="h-3.5 w-3.5 text-brand shrink-0" aria-hidden="true" />}
          </DropdownItem>
        );
      })}
    </Dropdown>
  );
}
