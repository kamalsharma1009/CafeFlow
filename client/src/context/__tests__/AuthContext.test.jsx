import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContainer } from '../../components/ui/index.js';
import { useAuth } from '../../hooks/useAuth.js';
import * as authService from '../../modules/auth/services/authService.js';
import { getAccessToken, resetTokenManager } from '../../utils/tokenManager.js';
import { AuthProvider } from '../AuthContext.jsx';
import { ToastProvider } from '../ToastContext.jsx';

vi.mock('../../modules/auth/services/authService.js', () => ({
  loginRequest: vi.fn(),
  refreshSessionRequest: vi.fn(),
  logoutRequest: vi.fn(),
  logoutAllRequest: vi.fn(),
  fetchCurrentUserRequest: vi.fn(),
}));

function AuthHarness({ queryClient }) {
  const auth = useAuth();
  return (
    <div>
      <div data-testid="init">{String(auth.isInitializing)}</div>
      <div data-testid="authed">{String(auth.isAuthenticated)}</div>
      <div data-testid="user-email">{auth.user?.email || 'none'}</div>
      <div data-testid="net-error">{auth.initNetworkError || 'none'}</div>
      <button
        type="button"
        onClick={() => auth.login({ email: 'owner@brew.in', password: 'Password@123' })}
      >
        Trigger Login
      </button>
      <button type="button" onClick={() => auth.logout()}>
        Trigger Logout
      </button>
      <button type="button" onClick={() => auth.logoutAll()}>
        Trigger Logout All
      </button>
      <button
        type="button"
        onClick={() => queryClient.setQueryData(['sensitive-cafe'], { secret: true })}
      >
        Seed Cache
      </button>
    </div>
  );
}

function renderAuthHarness() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const utils = render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <AuthHarness queryClient={queryClient} />
        </AuthProvider>
        <ToastContainer />
      </ToastProvider>
    </QueryClientProvider>
  );

  return { ...utils, queryClient };
}

describe('AuthContext lifecycle', () => {
  beforeEach(() => {
    resetTokenManager();
    vi.clearAllMocks();
  });

  afterEach(() => {
    resetTokenManager();
  });

  it('hydrates authenticated session on startup when initial refresh succeeds', async () => {
    authService.refreshSessionRequest.mockResolvedValueOnce({
      accessToken: 'startup-token',
      user: { id: 'u1', email: 'aarav@brew.in', fullName: 'Aarav', isOwner: true },
      cafe: { id: 'c1', name: 'Brew & Co' },
      branch: { id: 'b1', name: 'Main Branch' },
    });

    renderAuthHarness();

    await waitFor(() => {
      expect(screen.getByTestId('init')).toHaveTextContent('false');
    });
    expect(screen.getByTestId('authed')).toHaveTextContent('true');
    expect(screen.getByTestId('user-email')).toHaveTextContent('aarav@brew.in');
    expect(getAccessToken()).toBe('startup-token');
  });

  it('marks user unauthenticated when initial refresh fails with 401', async () => {
    authService.refreshSessionRequest.mockRejectedValueOnce({
      __isNormalizedApiError: true,
      status: 401,
      isUnauthorized: true,
      isNetworkError: false,
      message: 'Refresh token missing.',
    });

    renderAuthHarness();

    await waitFor(() => {
      expect(screen.getByTestId('init')).toHaveTextContent('false');
    });
    expect(screen.getByTestId('authed')).toHaveTextContent('false');
    expect(screen.getByTestId('net-error')).toHaveTextContent('none');
  });

  it('exposes initNetworkError separately when startup refresh encounters a network error', async () => {
    authService.refreshSessionRequest.mockRejectedValueOnce({
      __isNormalizedApiError: true,
      status: null,
      isUnauthorized: false,
      isNetworkError: true,
      message: 'Unable to reach the CafeFlow server.',
    });

    renderAuthHarness();

    await waitFor(() => {
      expect(screen.getByTestId('init')).toHaveTextContent('false');
    });
    expect(screen.getByTestId('authed')).toHaveTextContent('false');
    expect(screen.getByTestId('net-error')).toHaveTextContent('Unable to reach the CafeFlow server.');
  });

  it('clears local auth state and TanStack Query cache even when logout fails remotely', async () => {
    const user = userEvent.setup();
    authService.refreshSessionRequest.mockResolvedValueOnce({
      accessToken: 'initial-token',
      user: { id: 'u1', email: 'aarav@brew.in', isOwner: true },
      cafe: { id: 'c1', name: 'Brew & Co' },
      branch: { id: 'b1', name: 'Main Branch' },
    });
    authService.logoutRequest.mockRejectedValueOnce(new Error('Network fail'));

    const { queryClient } = renderAuthHarness();

    await waitFor(() => {
      expect(screen.getByTestId('authed')).toHaveTextContent('true');
    });

    await user.click(screen.getByRole('button', { name: 'Seed Cache' }));
    expect(queryClient.getQueryData(['sensitive-cafe'])).toEqual({ secret: true });

    await user.click(screen.getByRole('button', { name: 'Trigger Logout' }));

    await waitFor(() => {
      expect(screen.getByTestId('authed')).toHaveTextContent('false');
    });
    expect(getAccessToken()).toBeNull();
    expect(queryClient.getQueryData(['sensitive-cafe'])).toBeUndefined();
    expect(screen.getByText('Signed out locally')).toBeInTheDocument();
  });

  it('revokes all sessions on logoutAll and clears in-memory token', async () => {
    const user = userEvent.setup();
    authService.refreshSessionRequest.mockRejectedValueOnce({
      __isNormalizedApiError: true,
      status: 401,
      isUnauthorized: true,
      isNetworkError: false,
      message: 'No session',
    });
    authService.loginRequest.mockResolvedValueOnce({
      accessToken: 'login-token',
      user: { id: 'u1', email: 'owner@brew.in', isOwner: true },
      cafe: { id: 'c1', name: 'Brew & Co' },
      branch: { id: 'b1', name: 'Main Branch' },
    });
    authService.logoutAllRequest.mockResolvedValueOnce(undefined);

    renderAuthHarness();

    await waitFor(() => {
      expect(screen.getByTestId('init')).toHaveTextContent('false');
    });

    await user.click(screen.getByRole('button', { name: 'Trigger Login' }));
    await waitFor(() => {
      expect(screen.getByTestId('authed')).toHaveTextContent('true');
    });
    expect(getAccessToken()).toBe('login-token');

    await user.click(screen.getByRole('button', { name: 'Trigger Logout All' }));

    await waitFor(() => {
      expect(screen.getByTestId('authed')).toHaveTextContent('false');
    });
    expect(authService.logoutAllRequest).toHaveBeenCalledTimes(1);
    expect(getAccessToken()).toBeNull();
    expect(screen.getByText('All sessions revoked')).toBeInTheDocument();
  });
});
