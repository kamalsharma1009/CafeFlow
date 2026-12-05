import { useContext } from 'react';
import { ThemeContext } from '../context/contexts.js';

/**
 * Access current theme state and toggleTheme action.
 */
export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
