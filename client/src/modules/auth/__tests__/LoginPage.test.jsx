import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContainer } from '../../../components/ui/index.js';
import { AuthProvider } from '../../../context/AuthContext.jsx';
import { ThemeProvider } from '../../../context/ThemeContext.jsx';
import { ToastProvider } from '../../../context/ToastContext.jsx';
import * as authService from '../services/authService.js';
import { LoginPage } from '../pages/LoginPage.jsx';

vi.mock('../services/authService.js', () => ({
  loginRequest: vi.fn(),
  refreshSessionRequest: vi.fn(),
  logoutRequest: vi.fn(),
  logoutAllRequest: vi.fn(),
  fetchCurrentUserRequest: vi.fn(),
}));

function renderLoginPage(initialEntries = ['/login']) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider initialAuth={{ isInitializing: false }}>
            <MemoryRouter initialEntries={initialEntries}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/app" element={<div>Owner App Destination</div>} />
                <Route path="/app/branches" element={<div>Intended Branches Route</div>} />
              </Routes>
            </MemoryRouter>
            <ToastContainer />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it('displays validation messages when submitting empty/invalid inputs', async () => {
    const user = userEvent.setup();
    renderLoginPage();

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(authService.loginRequest).not.toHaveBeenCalled();
  });

  it('toggles password visibility', async () => {
    const user = userEvent.setup();
    renderLoginPage();

    const passwordInput = screen.getByLabelText(/password/i, { selector: 'input' });
    expect(passwordInput).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: /hide password/i }));
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('submits credentials, remembers email when checked, and navigates to intended destination', async () => {
    const user = userEvent.setup();
    authService.loginRequest.mockResolvedValueOnce({
      accessToken: 'jwt-123',
      user: { id: 'u1', fullName: 'Owner', email: 'owner@cafe.in', isOwner: true },
      cafe: { id: 'c1', name: 'Cafe One' },
      branch: { id: 'b1', name: 'Main' },
    });

    renderLoginPage([{ pathname: '/login', state: { from: { pathname: '/app/branches' } } }]);

    await user.type(screen.getByLabelText(/email address/i), 'owner@cafe.in');
    await user.type(screen.getByLabelText(/password/i, { selector: 'input' }), 'Secret@123');
    await user.click(screen.getByLabelText(/remember email/i));
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText('Intended Branches Route')).toBeInTheDocument();
    });

    expect(authService.loginRequest).toHaveBeenCalledWith({
      email: 'owner@cafe.in',
      password: 'Secret@123',
    });
    expect(window.localStorage.getItem('cafeflow_remembered_email')).toBe('owner@cafe.in');
  });

  it('renders invalid credentials error message on 401', async () => {
    const user = userEvent.setup();
    authService.loginRequest.mockRejectedValueOnce({
      __isNormalizedApiError: true,
      status: 401,
      isUnauthorized: true,
      isNetworkError: false,
      fieldErrors: {},
      message: 'Invalid email or password.',
    });

    renderLoginPage();

    await user.type(screen.getByLabelText(/email address/i), 'owner@cafe.in');
    await user.type(screen.getByLabelText(/password/i, { selector: 'input' }), 'wrong');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Invalid email or password.')).toBeInTheDocument();
  });

  it('renders network error message when server is unreachable', async () => {
    const user = userEvent.setup();
    authService.loginRequest.mockRejectedValueOnce({
      __isNormalizedApiError: true,
      status: null,
      isUnauthorized: false,
      isNetworkError: true,
      fieldErrors: {},
      message: 'Unable to reach the CafeFlow server. Check your internet connection and try again.',
    });

    renderLoginPage();

    await user.type(screen.getByLabelText(/email address/i), 'owner@cafe.in');
    await user.type(screen.getByLabelText(/password/i, { selector: 'input' }), 'Secret@123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(
      await screen.findByText(/Unable to reach the CafeFlow server/i)
    ).toBeInTheDocument();
  });
});
