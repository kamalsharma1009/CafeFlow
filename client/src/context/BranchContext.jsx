import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import { listBranchesRequest } from '../modules/branches/services/branchService.js';
import { BranchContext } from './contexts.js';

/**
 * Centralized branch context.
 * Syncs available branches from GET /branches when authenticated and tracks
 * the active UI branch view (defaulting to the user's assigned auth branch).
 */
export function BranchProvider({ children }) {
  const { cafe, branch: authBranch, isAuthenticated } = useAuth();
  const [selectedBranchId, setSelectedBranchId] = useState(null);

  const { data: fetchedBranches } = useQuery({
    queryKey: ['branches'],
    queryFn: listBranchesRequest,
    enabled: Boolean(isAuthenticated),
    staleTime: 30_000,
  });

  const availableBranches = useMemo(() => {
    if (Array.isArray(fetchedBranches) && fetchedBranches.length > 0) {
      return fetchedBranches;
    }
    return authBranch ? [authBranch] : [];
  }, [fetchedBranches, authBranch]);

  const currentBranch = useMemo(() => {
    if (selectedBranchId) {
      const found = availableBranches.find((item) => item.id === selectedBranchId);
      if (found) return found;
    }
    if (authBranch?.id) {
      const synced = availableBranches.find((item) => item.id === authBranch.id);
      if (synced) return synced;
    }
    return authBranch || availableBranches[0] || null;
  }, [availableBranches, authBranch, selectedBranchId]);

  const selectBranch = useCallback((branchId) => {
    setSelectedBranchId(branchId || null);
  }, []);

  const value = useMemo(
    () => ({
      currentCafe: cafe,
      currentBranch,
      assignedBranch: authBranch,
      branches: availableBranches,
      selectBranch,
    }),
    [cafe, currentBranch, authBranch, availableBranches, selectBranch]
  );

  return <BranchContext.Provider value={value}>{children}</BranchContext.Provider>;
}
