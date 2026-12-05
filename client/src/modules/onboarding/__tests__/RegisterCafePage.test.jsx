import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContainer } from '../../../components/ui/index.js';
import { AuthProvider } from '../../../context/AuthContext.jsx';
import { ThemeProvider } from '../../../context/ThemeContext.jsx';
import { ToastProvider } from '../../../context/ToastContext.jsx';
import { getAccessToken, resetTokenManager } from '../../../utils/tokenManager.js';
import * as onboardingService from '../services/onboardingService.js';
import { RegisterCafePage } from '../pages/RegisterCafePage.jsx';

vi.mock('../services/onboardingService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    registerCafeRequest: vi.fn(),
  };
});

function renderRegisterPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider initialAuth={{ isInitializing: false }}>
            <MemoryRouter initialEntries={['/register']}>
              <Routes>
                <Route path="/register" element={<RegisterCafePage />} />
                <Route path="/app" element={<div>Authenticated App Home</div>} />
              </Routes>
            </MemoryRouter>
            <ToastContainer />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe('RegisterCafePage Onboarding Wizard', () => {
  beforeEach(() => {
    resetTokenManager();
    vi.clearAllMocks();
  });

  it('validates step 1 fields and blocks advancing when invalid', async () => {
    const user = userEvent.setup();
    renderRegisterPage();

    await user.click(screen.getByRole('button', { name: /continue/i }));
    expect(await screen.findByText('Cafe name must be at least 2 characters')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/cafe \/ restaurant name/i), 'Brew & Co');
    await user.type(screen.getByLabelText(/gstin/i), 'BADGSTIN');
    await user.click(screen.getByRole('button', { name: /continue/i }));

    expect(await screen.findByText(/invalid gstin format/i)).toBeInTheDocument();
  });

  it(
    'supports forward, backward, and review-edit navigation while preserving inputs',
    async () => {
      const user = userEvent.setup();
      renderRegisterPage();

      // Step 1
      await user.type(screen.getByLabelText(/cafe \/ restaurant name/i), 'Artisan Roasters');
      await user.click(screen.getByRole('button', { name: /continue/i }));

      // Step 2
      expect(await screen.findByText('Step 2: Main Branch Information')).toBeInTheDocument();
      const branchInput = screen.getByLabelText(/main branch name/i);
      await user.clear(branchInput);
      await user.type(branchInput, 'Indiranagar Flagship');
      await user.type(screen.getByLabelText(/city/i), 'Bengaluru');
      await user.click(screen.getByRole('button', { name: /continue/i }));

      // Step 3
      expect(await screen.findByText('Step 3: Primary Owner Account')).toBeInTheDocument();
      await user.type(screen.getByLabelText(/owner full name/i), 'Aarav Sharma');
      await user.type(screen.getByLabelText(/owner email/i), 'aarav@artisan.in');
      await user.type(screen.getByLabelText(/^password/i, { selector: 'input' }), 'Password@123');
      await user.type(screen.getByLabelText(/confirm password/i, { selector: 'input' }), 'Mismatch');
      await user.click(screen.getByRole('button', { name: /continue/i }));

      expect(await screen.findByText('Passwords do not match')).toBeInTheDocument();

      const confirmInput = screen.getByLabelText(/confirm password/i, { selector: 'input' });
      await user.clear(confirmInput);
      await user.type(confirmInput, 'Password@123');
      await user.click(screen.getByRole('button', { name: /continue/i }));

      // Step 4 Review
      expect(await screen.findByText('Step 4: Review & Submit')).toBeInTheDocument();
      expect(screen.getByText('Artisan Roasters')).toBeInTheDocument();
      expect(screen.getByText('Indiranagar Flagship')).toBeInTheDocument();
      expect(screen.getByText('Aarav Sharma')).toBeInTheDocument();

      // Jump back via Edit Business and update name
      await user.click(screen.getByRole('button', { name: /edit business/i }));
      expect(await screen.findByText('Step 1: Business Information')).toBeInTheDocument();
      const cafeInput = screen.getByLabelText(/cafe \/ restaurant name/i);
      expect(cafeInput).toHaveValue('Artisan Roasters');
      await user.clear(cafeInput);
      await user.type(cafeInput, 'Artisan Coffee Co');

      // Back button check from step 2 to step 1
      await user.click(screen.getByRole('button', { name: /continue/i }));
      expect(await screen.findByText('Step 2: Main Branch Information')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /back/i }));
      expect(await screen.findByText('Step 1: Business Information')).toBeInTheDocument();
    },
    15000
  );

  it('prevents duplicate submissions, omits blank optional fields, and initializes auth on success', async () => {
    const user = userEvent.setup();

    let resolveRequest;
    onboardingService.registerCafeRequest.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        })
    );

    renderRegisterPage();

    // Step 1
    await user.type(screen.getByLabelText(/cafe \/ restaurant name/i), 'Roast House');
    await user.click(screen.getByRole('button', { name: /continue/i }));

    // Step 2
    await screen.findByText('Step 2: Main Branch Information');
    await user.click(screen.getByRole('button', { name: /continue/i }));

    // Step 3
    await screen.findByText('Step 3: Primary Owner Account');
    await user.type(screen.getByLabelText(/owner full name/i), 'Meera Nair');
    await user.type(screen.getByLabelText(/owner email/i), 'meera@roasthouse.in');
    await user.type(screen.getByLabelText(/^password/i, { selector: 'input' }), 'Password@123');
    await user.type(
      screen.getByLabelText(/confirm password/i, { selector: 'input' }),
      'Password@123'
    );
    await user.click(screen.getByRole('button', { name: /continue/i }));

    // Step 4 Submit twice rapidly
    const submitBtn = await screen.findByRole('button', { name: /create cafe workspace/i });
    await user.click(submitBtn);
    await user.click(submitBtn);

    expect(submitBtn).toBeDisabled();
    expect(onboardingService.registerCafeRequest).toHaveBeenCalledTimes(1);

    // Verify blank optional fields were omitted
    expect(onboardingService.registerCafeRequest).toHaveBeenCalledWith({
      cafeName: 'Roast House',
      businessCategory: 'CAFE',
      operatingStructure: 'SINGLE_LOCATION',
      taxMode: 'NO_GST',
      mainBranchName: 'Main Branch',
      ownerName: 'Meera Nair',
      email: 'meera@roasthouse.in',
      password: 'Password@123',
    });

    resolveRequest({
      accessToken: 'reg-jwt-token',
      user: { id: 'u1', fullName: 'Meera Nair', email: 'meera@roasthouse.in', isOwner: true },
      cafe: { id: 'c1', name: 'Roast House' },
      branch: { id: 'b1', name: 'Main Branch', isMain: true },
    });

    await waitFor(() => {
      expect(screen.getByText('Authenticated App Home')).toBeInTheDocument();
    });
    expect(getAccessToken()).toBe('reg-jwt-token');
  });

  it('displays server-side validation and conflict errors on Step 4', async () => {
    const user = userEvent.setup();
    onboardingService.registerCafeRequest.mockRejectedValueOnce({
      __isNormalizedApiError: true,
      status: 400,
      isNetworkError: false,
      fieldErrors: { email: 'Valid email is required' },
      errors: [{ field: 'body.email', message: 'Valid email is required' }],
      message: 'Validation failed',
    });

    renderRegisterPage();

    await user.type(screen.getByLabelText(/cafe \/ restaurant name/i), 'Roast House');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    await screen.findByText('Step 2: Main Branch Information');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    await screen.findByText('Step 3: Primary Owner Account');
    await user.type(screen.getByLabelText(/owner full name/i), 'Meera Nair');
    await user.type(screen.getByLabelText(/owner email/i), 'meera@roasthouse.in');
    await user.type(screen.getByLabelText(/^password/i, { selector: 'input' }), 'Password@123');
    await user.type(
      screen.getByLabelText(/confirm password/i, { selector: 'input' }),
      'Password@123'
    );
    await user.click(screen.getByRole('button', { name: /continue/i }));

    await user.click(await screen.findByRole('button', { name: /create cafe workspace/i }));

    expect(await screen.findByText('Validation failed')).toBeInTheDocument();
    expect(screen.getByText(/email: Valid email is required/i)).toBeInTheDocument();
  });
});
