import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContainer } from '../../../components/ui/index.js';
import { AuthProvider } from '../../../context/AuthContext.jsx';
import { ThemeProvider } from '../../../context/ThemeContext.jsx';
import { ToastProvider } from '../../../context/ToastContext.jsx';
import * as branchService from '../services/branchService.js';
import { BranchDetailPage } from '../pages/BranchDetailPage.jsx';
import { BranchesPage } from '../pages/BranchesPage.jsx';

vi.mock('../services/branchService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    listBranchesRequest: vi.fn(),
    getBranchByIdRequest: vi.fn(),
    createBranchRequest: vi.fn(),
    updateBranchRequest: vi.fn(),
  };
});

const ownerAuth = {
  accessToken: 'owner-token',
  isInitializing: false,
  user: { id: 'u1', fullName: 'Aarav', email: 'aarav@brew.in', isOwner: true },
  cafe: { id: 'c1', name: 'Brew & Co' },
  branch: { id: 'b1', name: 'Main Branch', code: 'MAIN', isMain: true, isActive: true },
};

const staffAuth = {
  accessToken: 'staff-token',
  isInitializing: false,
  user: { id: 'u2', fullName: 'Riya', email: 'riya@brew.in', isOwner: false },
  cafe: { id: 'c1', name: 'Brew & Co' },
  branch: { id: 'b1', name: 'Main Branch', code: 'MAIN', isMain: true, isActive: true },
};

const sampleBranches = [
  {
    id: 'b1',
    cafeId: 'c1',
    name: 'Main Branch',
    code: 'MAIN',
    phone: '9876543210',
    address: 'MG Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560001',
    isMain: true,
    isActive: true,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'b2',
    cafeId: 'c1',
    name: 'Indiranagar Outlet',
    code: 'IND01',
    phone: '9988776655',
    address: '100 Feet Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
    isMain: false,
    isActive: true,
    createdAt: '2026-12-02T10:00:00.000Z',
    updatedAt: '2026-12-02T10:00:00.000Z',
  },
];

function renderBranches(initialEntries = ['/app/branches'], auth = ownerAuth) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider initialAuth={auth}>
            <MemoryRouter initialEntries={initialEntries}>
              <Routes>
                <Route path="/app/branches" element={<BranchesPage />} />
                <Route path="/app/branches/:branchId" element={<BranchDetailPage />} />
              </Routes>
            </MemoryRouter>
            <ToastContainer />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe('Branches Management', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists branches and supports owner creation and editing', async () => {
    const user = userEvent.setup();
    branchService.listBranchesRequest.mockResolvedValue(sampleBranches);
    branchService.createBranchRequest.mockResolvedValueOnce({
      id: 'b3',
      cafeId: 'c1',
      name: 'Koramangala',
      code: 'KOR01',
      isMain: false,
      isActive: true,
    });
    branchService.updateBranchRequest.mockResolvedValueOnce({
      ...sampleBranches[1],
      name: 'Indiranagar Flagship',
    });

    renderBranches();

    expect(await screen.findByText('Main Branch')).toBeInTheDocument();
    expect(screen.getByText('IND01')).toBeInTheDocument();

    // Create branch
    await user.click(screen.getByRole('button', { name: /add branch/i }));
    await user.type(screen.getByLabelText(/branch name/i), 'Koramangala');
    await user.type(screen.getByLabelText(/branch code/i), 'kor01');
    await user.click(screen.getByRole('button', { name: /create branch/i }));

    await waitFor(() => {
      expect(branchService.createBranchRequest).toHaveBeenCalledWith({
        name: 'Koramangala',
        code: 'KOR01',
      });
    });
    expect(await screen.findByText('Branch created')).toBeInTheDocument();

    // Edit non-main branch
    await user.click(screen.getByRole('button', { name: /edit indiranagar outlet/i }));
    const editName = screen.getByLabelText(/branch name/i);
    await user.clear(editName);
    await user.type(editName, 'Indiranagar Flagship');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(branchService.updateBranchRequest).toHaveBeenCalledWith({
        branchId: 'b2',
        payload: expect.objectContaining({
          name: 'Indiranagar Flagship',
          isActive: true,
        }),
      });
    });
    expect(await screen.findByText('Branch updated')).toBeInTheDocument();
  });

  it('renders empty state when cafe has no branches', async () => {
    branchService.listBranchesRequest.mockResolvedValueOnce([]);
    renderBranches();

    expect(await screen.findByText('No branches found')).toBeInTheDocument();
  });

  it('renders error state and retries on API failure', async () => {
    const user = userEvent.setup();
    branchService.listBranchesRequest
      .mockRejectedValueOnce({ message: 'Failed to connect' })
      .mockResolvedValueOnce(sampleBranches);

    renderBranches();

    expect(await screen.findByText('Unable to load branches')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(await screen.findByText('Main Branch')).toBeInTheDocument();
  });

  it('hides create and edit branch controls for non-owner staff', async () => {
    branchService.listBranchesRequest.mockResolvedValueOnce(sampleBranches);
    renderBranches(['/app/branches'], staffAuth);

    expect(await screen.findByText('Main Branch')).toBeInTheDocument();
    expect(screen.getByText(/only cafe owners can create or edit branches/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add branch/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /edit main branch/i })).not.toBeInTheDocument();
  });

  it('navigates to BranchDetailPage and renders full branch details', async () => {
    branchService.listBranchesRequest.mockResolvedValueOnce(sampleBranches);
    branchService.getBranchByIdRequest.mockResolvedValueOnce(sampleBranches[1]);

    renderBranches(['/app/branches/b2']);

    expect(await screen.findByRole('heading', { name: 'Indiranagar Outlet' })).toBeInTheDocument();
    expect(screen.getByText('100 Feet Road')).toBeInTheDocument();
    expect(screen.getByText('560038')).toBeInTheDocument();
  });
});
