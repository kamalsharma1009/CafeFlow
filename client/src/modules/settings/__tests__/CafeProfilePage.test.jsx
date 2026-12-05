import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContainer } from '../../../components/ui/index.js';
import { AuthProvider } from '../../../context/AuthContext.jsx';
import { ThemeProvider } from '../../../context/ThemeContext.jsx';
import { ToastProvider } from '../../../context/ToastContext.jsx';
import * as cafeService from '../services/cafeService.js';
import { CafeProfilePage } from '../pages/CafeProfilePage.jsx';

vi.mock('../services/cafeService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getCurrentCafeRequest: vi.fn(),
    updateCurrentCafeRequest: vi.fn(),
  };
});

const ownerAuth = {
  accessToken: 'owner-token',
  isInitializing: false,
  user: { id: 'u1', fullName: 'Aarav', email: 'aarav@brew.in', isOwner: true },
  cafe: { id: 'c1', name: 'Brew & Co' },
  branch: { id: 'b1', name: 'Main Branch' },
};

const staffAuth = {
  accessToken: 'staff-token',
  isInitializing: false,
  user: { id: 'u2', fullName: 'Riya', email: 'riya@brew.in', isOwner: false },
  cafe: { id: 'c1', name: 'Brew & Co' },
  branch: { id: 'b1', name: 'Main Branch' },
};

const sampleCafe = {
  id: 'c1',
  name: 'Brew & Co',
  slug: 'brew-co-123',
  businessCategory: 'CAFE',
  operatingStructure: 'SINGLE_LOCATION',
  gstin: null,
  taxMode: 'NO_GST',
  currency: 'INR',
  timezone: 'Asia/Kolkata',
  isActive: true,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-02T10:00:00.000Z',
  _count: { branches: 2, users: 4 },
};

function renderCafeProfile(auth = ownerAuth) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider initialAuth={auth}>
            <MemoryRouter>
              <CafeProfilePage />
            </MemoryRouter>
            <ToastContainer />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe('CafeProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads and displays current cafe profile details', async () => {
    cafeService.getCurrentCafeRequest.mockResolvedValueOnce(sampleCafe);
    renderCafeProfile();

    expect(await screen.findByText('Brew & Co')).toBeInTheDocument();
    expect(screen.getByText('Cafe & Coffee Shop')).toBeInTheDocument();
    expect(screen.getByText('Single Location')).toBeInTheDocument();
    expect(screen.getByText('2 branch(es) • 4 user(s)')).toBeInTheDocument();
  });

  it('allows owner to edit and save cafe profile updates', async () => {
    const user = userEvent.setup();
    const updatedCafe = {
      ...sampleCafe,
      name: 'Brew & Co Roastery',
      taxMode: 'GST_REGULAR',
      gstin: '29ABCDE1234F1Z5',
    };
    cafeService.getCurrentCafeRequest
      .mockResolvedValueOnce(sampleCafe)
      .mockResolvedValue(updatedCafe);
    cafeService.updateCurrentCafeRequest.mockResolvedValueOnce(updatedCafe);

    renderCafeProfile();

    await user.click(await screen.findByRole('button', { name: /edit cafe profile/i }));

    const nameInput = screen.getByLabelText(/cafe name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Brew & Co Roastery');
    await user.selectOptions(screen.getByLabelText(/tax mode/i), 'GST_REGULAR');
    await user.type(screen.getByLabelText(/gstin/i), '29ABCDE1234F1Z5');

    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(cafeService.updateCurrentCafeRequest).toHaveBeenCalledWith({
        name: 'Brew & Co Roastery',
        businessCategory: 'CAFE',
        operatingStructure: 'SINGLE_LOCATION',
        taxMode: 'GST_REGULAR',
        gstin: '29ABCDE1234F1Z5',
        timezone: 'Asia/Kolkata',
      });
    });

    expect(await screen.findByText('Cafe profile updated')).toBeInTheDocument();
  });

  it('hides edit controls for non-owner staff', async () => {
    cafeService.getCurrentCafeRequest.mockResolvedValueOnce(sampleCafe);
    renderCafeProfile(staffAuth);

    expect(await screen.findByText('Brew & Co')).toBeInTheDocument();
    expect(screen.getByText(/only cafe owners can edit cafe profile settings/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /edit cafe profile/i })).not.toBeInTheDocument();
  });

  it('renders error state with retry when loading cafe profile fails', async () => {
    const user = userEvent.setup();
    cafeService.getCurrentCafeRequest
      .mockRejectedValueOnce({ message: 'Database unavailable' })
      .mockResolvedValueOnce(sampleCafe);

    renderCafeProfile();

    expect(await screen.findByText('Unable to load cafe profile')).toBeInTheDocument();
    expect(screen.getByText('Database unavailable')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(await screen.findByText('Brew & Co')).toBeInTheDocument();
  });
});
