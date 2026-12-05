import { useContext } from 'react';
import { UiModeContext } from '../context/contexts.js';

/**
 * Access Simple/Advanced UI mode state.
 */
export function useUiMode() {
  const context = useContext(UiModeContext);
  if (!context) {
    throw new Error('useUiMode must be used within a UiModeProvider');
  }
  return context;
}
