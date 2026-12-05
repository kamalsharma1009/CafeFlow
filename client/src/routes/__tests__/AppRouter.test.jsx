import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ToastContainer } from '../../components/ui/index.js';
import { AuthProvider } from '../../context/AuthContext.jsx';
import { BranchProvider } from '../../context/BranchContext.jsx';
import { ThemeProvider } from '../../context/ThemeContext.jsx';
import { ToastProvider } from '../../context/ToastContext.jsx';
import { UiModeProvider } from '../../context/UiModeContext.jsx';
import { AppRouter } from '../AppRouter.jsx';

vi.mock('../../modules/branches/services/branchService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    listBranchesRequest: vi.fn().mockResolvedValue([]),
  };
});

vi.mock('../../modules/settings/services/subscriptionService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getCurrentSubscriptionRequest: vi.fn().mockResolvedValue({
      plan: 'FREE_TRIAL',
      status: 'TRIALING',
      maxBranches: 1,
      maxUsers: 5,
      features: { pos: true },
    }),
  };
});

function renderWithRouter({ initialEntries = ['/app'], initialAuth = null } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider initialAuth={initialAuth}>
            <UiModeProvider>
              <BranchProvider>
                <MemoryRouter initialEntries={initialEntries}>
                  <AppRouter />
                </MemoryRouter>
                <ToastContainer />
              </BranchProvider>
            </UiModeProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

const sampleAuth = {
  accessToken: 'test-token',
  isInitializing: false,
  user: {
    id: 'u1',
    fullName: 'Aarav Sharma',
    email: 'aarav@brewco.in',
    isOwner: true,
    isPrimaryOwner: true,
  },
  cafe: {
    id: 'c1',
    name: 'Brew & Co',
    operatingStructure: 'SINGLE_LOCATION',
  },
  branch: {
    id: 'b1',
    name: 'Main Branch',
    code: 'MAIN',
  },
};

describe('Stage 3 Routing, Guards & OwnerLayout', () => {
  it('redirects unauthenticated users from /app to /login', () => {
    renderWithRouter({
      initialEntries: ['/app'],
      initialAuth: { isInitializing: false },
    });
    expect(screen.getByText('Sign in to CafeFlow')).toBeInTheDocument();
  });

  it('shows initialization spinner while auth is initializing', () => {
    renderWithRouter({
      initialEntries: ['/app'],
      initialAuth: { isInitializing: true },
    });
    expect(screen.getByRole('status', { name: /restoring session/i })).toBeInTheDocument();
  });

  it('redirects authenticated users away from /login to /app', () => {
    renderWithRouter({
      initialEntries: ['/login'],
      initialAuth: sampleAuth,
    });
    expect(screen.getByText(/Welcome, Aarav Sharma/i)).toBeInTheDocument();
  });

  it('renders OwnerLayout, mobile drawer, and Simple/Advanced mode toggle', async () => {
    const user = userEvent.setup();
    renderWithRouter({
      initialEntries: ['/app/settings'],
      initialAuth: sampleAuth,
    });

    expect(screen.getByText('Workspace Settings')).toBeInTheDocument();
    // Simple mode hides Advanced items like Inventory
    expect(screen.queryByText('Inventory')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /advanced mode/i }));
    expect(screen.getByText('Inventory')).toBeInTheDocument();

    // Mobile drawer opens and closes
    await user.click(screen.getByRole('button', { name: /open navigation menu/i }));
    expect(screen.getByRole('dialog', { name: /mobile navigation/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /close navigation menu/i }));
    expect(screen.queryByRole('dialog', { name: /mobile navigation/i })).not.toBeInTheDocument();
  });

  it('renders 404 NotFoundPage for unmatched routes', () => {
    renderWithRouter({
      initialEntries: ['/unknown-route'],
      initialAuth: sampleAuth,
    });
    expect(screen.getByRole('heading', { name: 'Page Not Found' })).toBeInTheDocument();
  });
});
