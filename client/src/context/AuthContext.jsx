import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useToast } from '../hooks/useToast.js';
import {
  loginRequest,
  logoutAllRequest,
  logoutRequest,
  refreshSessionRequest,
} from '../modules/auth/services/authService.js';
import { registerCafeRequest } from '../modules/onboarding/services/onboardingService.js';
import { normalizeApiError } from '../utils/errorNormalizer.js';
import {
  clearAccessToken,
  setAccessToken,
  setAuthCallbacks,
} from '../utils/tokenManager.js';
import { AuthContext } from './contexts.js';

const EMPTY_AUTH_STATE = {
  user: null,
  cafe: null,
  branch: null,
  accessToken: null,
  isInitializing: false,
  initNetworkError: null,
};

/**
 * Centralized Authentication Provider.
 *
 * - Keeps access tokens in module memory via tokenManager (never web storage).
 * - Restores session on startup via single-flight POST /auth/refresh (HttpOnly cookie).
 * - Clears local auth state & TanStack Query cache deterministically on logout/expiry.
 */
export function AuthProvider({ children, initialAuth = null }) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const isMountedRef = useRef(true);
  const startupAttemptedRef = useRef(false);

  const [authState, setAuthState] = useState(() => {
    if (initialAuth) {
      if (initialAuth.accessToken) {
        setAccessToken(initialAuth.accessToken);
      }
      return {
        user: initialAuth.user ?? null,
        cafe: initialAuth.cafe ?? null,
        branch: initialAuth.branch ?? null,
        accessToken: initialAuth.accessToken ?? null,
        isInitializing: initialAuth.isInitializing ?? false,
        initNetworkError: initialAuth.initNetworkError ?? null,
      };
    }

    return {
      user: null,
      cafe: null,
      branch: null,
      accessToken: null,
      isInitializing: true,
      initNetworkError: null,
    };
  });

  const applySession = useCallback((sessionData) => {
    if (!sessionData?.accessToken) return;
    setAccessToken(sessionData.accessToken);
    if (!isMountedRef.current) return;

    setAuthState({
      user: sessionData.user ?? null,
      cafe: sessionData.cafe ?? null,
      branch: sessionData.branch ?? null,
      accessToken: sessionData.accessToken,
      isInitializing: false,
      initNetworkError: null,
    });
  }, []);

  const clearLocalAuth = useCallback(() => {
    clearAccessToken();
    queryClient.clear();
    if (!isMountedRef.current) return;
    setAuthState(EMPTY_AUTH_STATE);
  }, [queryClient]);

  const updateAuthContext = useCallback((partial) => {
    if (partial && 'accessToken' in partial) {
      if (partial.accessToken) {
        setAccessToken(partial.accessToken);
      } else {
        clearAccessToken();
      }
    }
    if (!isMountedRef.current) return;
    setAuthState((prev) => ({
      ...prev,
      ...partial,
    }));
  }, []);

  const refreshSession = useCallback(async () => {
    const sessionData = await refreshSessionRequest();
    applySession(sessionData);
    return sessionData;
  }, [applySession]);

  const runStartupRefresh = useCallback(async () => {
    if (isMountedRef.current) {
      setAuthState((prev) => ({
        ...prev,
        isInitializing: true,
        initNetworkError: null,
      }));
    }

    try {
      await refreshSession();
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (normalized.isNetworkError) {
        if (isMountedRef.current) {
          setAuthState((prev) => ({
            ...prev,
            isInitializing: false,
            initNetworkError: normalized.message,
          }));
        }
        return;
      }

      // 401/403 from startup refresh simply means no valid session cookie exists yet.
      clearLocalAuth();
    }
  }, [clearLocalAuth, refreshSession]);

  useEffect(() => {
    isMountedRef.current = true;

    setAuthCallbacks({
      onSessionUpdated: (sessionData) => {
        applySession(sessionData);
      },
      onSessionExpired: () => {
        clearLocalAuth();
        showToast({
          title: 'Session Expired',
          description: 'Please sign in again to continue.',
          variant: 'warning',
        });
      },
    });

    if (!initialAuth && !startupAttemptedRef.current) {
      startupAttemptedRef.current = true;
      runStartupRefresh();
    }

    return () => {
      isMountedRef.current = false;
    };
  }, [applySession, clearLocalAuth, initialAuth, runStartupRefresh, showToast]);

  const login = useCallback(
    async (credentials) => {
      const sessionData = await loginRequest(credentials);
      applySession(sessionData);
      return sessionData;
    },
    [applySession]
  );

  const registerCafe = useCallback(
    async (payload) => {
      const sessionData = await registerCafeRequest(payload);
      applySession(sessionData);
      return sessionData;
    },
    [applySession]
  );

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
      showToast({
        title: 'Signed out',
        description: 'Your current session has been closed.',
        variant: 'info',
      });
    } catch {
      showToast({
        title: 'Signed out locally',
        description:
          'Local session cleared, but remote session revocation could not be confirmed.',
        variant: 'warning',
      });
    } finally {
      clearLocalAuth();
    }
  }, [clearLocalAuth, showToast]);

  const logoutAll = useCallback(async () => {
    try {
      await logoutAllRequest();
      showToast({
        title: 'All sessions revoked',
        description: 'You have been signed out from all devices.',
        variant: 'info',
      });
    } catch {
      showToast({
        title: 'Signed out locally',
        description:
          'Local session cleared, but remote revocation of all devices could not be confirmed.',
        variant: 'warning',
      });
    } finally {
      clearLocalAuth();
    }
  }, [clearLocalAuth, showToast]);

  const value = useMemo(
    () => ({
      user: authState.user,
      cafe: authState.cafe,
      branch: authState.branch,
      accessToken: authState.accessToken,
      isAuthenticated: Boolean(authState.accessToken && authState.user),
      isInitializing: authState.isInitializing,
      initNetworkError: authState.initNetworkError,
      login,
      registerCafe,
      logout,
      logoutAll,
      refreshSession,
      retryInitialization: runStartupRefresh,
      updateAuthContext,
    }),
    [
      authState,
      login,
      registerCafe,
      logout,
      logoutAll,
      refreshSession,
      runStartupRefresh,
      updateAuthContext,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
