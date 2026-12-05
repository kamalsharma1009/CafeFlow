import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContainer } from '../../../components/ui/index.js';
import { AuthProvider } from '../../../context/AuthContext.jsx';
import { BranchProvider } from '../../../context/BranchContext.jsx';
import { ThemeProvider } from '../../../context/ThemeContext.jsx';
import { ToastProvider } from '../../../context/ToastContext.jsx';
import { UiModeProvider } from '../../../context/UiModeContext.jsx';
import * as subscriptionService from '../../settings/services/subscriptionService.js';
import { SettingsPage } from '../../settings/pages/SettingsPage.jsx';
import * as teamService from '../services/teamService.js';
import { EmployeesPage } from '../pages/EmployeesPage.jsx';
import { RolesPage } from '../pages/RolesPage.jsx';

vi.mock('../../branches/services/branchService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, listBranchesRequest: vi.fn().mockResolvedValue([]) };
});

vi.mock('../../settings/services/subscriptionService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getCurrentSubscriptionRequest: vi.fn(),
    updateCurrentSubscriptionRequest: vi.fn(),
  };
});

vi.mock('../services/teamService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    listRolesRequest: vi.fn(),
    createRoleRequest: vi.fn(),
    assignUserRolesRequest: vi.fn(),
    listEmployeesRequest: vi.fn(),
    createEmployeeRequest: vi.fn(),
    updateUserStatusRequest: vi.fn(),
    markAttendanceRequest: vi.fn(),
  };
});

const ownerAuth = {
  accessToken: 'owner-token',
  isInitializing: false,
  user: { id: 'u1', fullName: 'Aarav', email: 'aarav@brew.in', isOwner: true, isPrimaryOwner: true },
  cafe: { id: 'c1', name: 'Brew & Co' },
  branch: { id: 'b1', name: 'Main Branch', code: 'MAIN' },
};

function renderTeamOrSettings(initialEntries) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider initialAuth={ownerAuth}>
            <UiModeProvider>
              <BranchProvider>
                <MemoryRouter initialEntries={initialEntries}>
                  <Routes>
                    <Route path="/app/employees" element={<EmployeesPage />} />
                    <Route path="/app/roles" element={<RolesPage />} />
                    <Route path="/app/settings" element={<SettingsPage />} />
                  </Routes>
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

describe('Stage 9: Employees, Roles/Permissions, Attendance & Subscriptions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists employees, protects primary owner from deactivation, adds employee with login, and marks attendance', async () => {
    const user = userEvent.setup();
    teamService.listRolesRequest.mockResolvedValue([
      { id: 'role-1', name: 'Cashier', rolePermissions: [], _count: { userRoles: 1 } },
    ]);
    teamService.listEmployeesRequest.mockResolvedValue([
      {
        id: 'emp-owner',
        fullName: 'Aarav Sharma',
        designation: 'Founder',
        user: {
          id: 'u1',
          email: 'aarav@brew.in',
          isOwner: true,
          isPrimaryOwner: true,
          isActive: true,
          userRoles: [],
        },
      },
      {
        id: 'emp-staff',
        fullName: 'Priya Nair',
        designation: 'Barista',
        user: null,
      },
    ]);
    teamService.createEmployeeRequest.mockResolvedValueOnce({
      id: 'emp-new',
      fullName: 'Karan Mehta',
    });
    teamService.markAttendanceRequest.mockResolvedValueOnce({
      status: 'PRESENT',
      date: '2026-12-05',
    });

    renderTeamOrSettings(['/app/employees']);

    expect(await screen.findByText('Aarav Sharma')).toBeInTheDocument();
    expect(screen.getByText('Primary Owner')).toBeInTheDocument();
    // Primary owner should never have a Deactivate button rendered
    expect(screen.queryByRole('button', { name: /deactivate/i })).not.toBeInTheDocument();

    // Create employee with login
    await user.click(screen.getByRole('button', { name: /add employee/i }));
    await user.type(screen.getByLabelText(/full name/i), 'Karan Mehta');
    await user.type(screen.getByLabelText(/designation/i), 'Cashier');
    await user.click(screen.getByLabelText(/create cafeflow login account/i));
    await user.type(screen.getByLabelText(/login email/i), 'karan@brew.in');
    await user.type(screen.getByLabelText(/initial password/i), 'Password@123');
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /^add employee$/i }));

    await waitFor(() => {
      expect(teamService.createEmployeeRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          fullName: 'Karan Mehta',
          designation: 'Cashier',
          createLogin: true,
          email: 'karan@brew.in',
          password: 'Password@123',
        })
      );
    });

    // Mark attendance for Priya
    const attendanceButtons = screen.getAllByRole('button', { name: /attendance/i });
    await user.click(attendanceButtons[1]);
    await user.click(screen.getByRole('button', { name: /save attendance/i }));
    await waitFor(() => {
      expect(teamService.markAttendanceRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          employeeId: 'emp-staff',
          status: 'PRESENT',
        })
      );
    });
  });

  it('creates a custom role with resource x action permission matrix', async () => {
    const user = userEvent.setup();
    teamService.listRolesRequest.mockResolvedValue([]);
    teamService.createRoleRequest.mockResolvedValueOnce({
      id: 'r1',
      name: 'Kitchen Lead',
      rolePermissions: [{ resource: 'orders', action: 'VIEW' }],
    });

    renderTeamOrSettings(['/app/roles']);

    await user.click(await screen.findByRole('button', { name: /create role/i }));
    await user.type(screen.getByLabelText(/role name/i), 'Kitchen Lead');
    await user.click(screen.getByLabelText('orders VIEW'));
    await user.click(screen.getByLabelText('inventory APPROVE'));
    await user.click(screen.getByRole('button', { name: /save role/i }));

    await waitFor(() => {
      expect(teamService.createRoleRequest).toHaveBeenCalledWith({
        name: 'Kitchen Lead',
        permissions: [
          { resource: 'orders', action: 'VIEW' },
          { resource: 'inventory', action: 'APPROVE' },
        ],
      });
    });
  });

  it('displays SaaS subscription plan & updates plan on SettingsPage', async () => {
    const user = userEvent.setup();
    subscriptionService.getCurrentSubscriptionRequest.mockResolvedValue({
      plan: 'FREE_TRIAL',
      status: 'TRIALING',
      maxBranches: 1,
      maxUsers: 5,
      features: { pos: true, kds: true },
    });
    subscriptionService.updateCurrentSubscriptionRequest.mockResolvedValueOnce({
      plan: 'GROWTH',
      status: 'ACTIVE',
      maxBranches: 5,
      maxUsers: 25,
      features: { pos: true, kds: true },
    });

    renderTeamOrSettings(['/app/settings']);

    expect(await screen.findByText('1 branch(es)')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText(/change plan/i), 'GROWTH');
    await user.click(screen.getByRole('button', { name: /update plan/i }));

    await waitFor(() => {
      expect(subscriptionService.updateCurrentSubscriptionRequest).toHaveBeenCalledWith({
        plan: 'GROWTH',
      });
    });
  });
});
