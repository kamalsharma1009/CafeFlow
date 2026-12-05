import { useContext } from 'react';
import { BranchContext } from '../context/contexts.js';

/**
 * Access current cafe and branch selection context.
 */
export function useBranch() {
  const context = useContext(BranchContext);
  if (!context) {
    throw new Error('useBranch must be used within a BranchProvider');
  }
  return context;
}
