import { useCallback, useMemo, useState } from 'react';
import { UiModeContext } from './contexts.js';
import { useAuth } from '../hooks/useAuth.js';

const UI_MODE_STORAGE_KEY = 'cafeflow_ui_mode';

function readStoredMode() {
  if (typeof window === 'undefined') return null;
  try {
    const value = window.localStorage.getItem(UI_MODE_STORAGE_KEY);
    return value === 'simple' || value === 'advanced' ? value : null;
  } catch {
    return null;
  }
}

/**
 * Provides Simple Mode vs Advanced Mode navigation visibility without separate apps.
 * Defaults to Advanced Mode for MULTI_BRANCH / CHAIN cafes and Simple Mode for SINGLE_LOCATION.
 */
export function UiModeProvider({ children }) {
  const { cafe } = useAuth();
  const [overrideMode, setOverrideMode] = useState(readStoredMode);

  const defaultMode =
    cafe?.operatingStructure === 'MULTI_BRANCH' || cafe?.operatingStructure === 'CHAIN'
      ? 'advanced'
      : 'simple';

  const mode = overrideMode || defaultMode;

  const setMode = useCallback((nextMode) => {
    if (nextMode !== 'simple' && nextMode !== 'advanced') return;
    setOverrideMode(nextMode);
    try {
      window.localStorage.setItem(UI_MODE_STORAGE_KEY, nextMode);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleMode = useCallback(() => {
    setMode(mode === 'advanced' ? 'simple' : 'advanced');
  }, [mode, setMode]);

  const value = useMemo(
    () => ({
      mode,
      isAdvancedMode: mode === 'advanced',
      setMode,
      toggleMode,
    }),
    [mode, setMode, toggleMode]
  );

  return <UiModeContext.Provider value={value}>{children}</UiModeContext.Provider>;
}
