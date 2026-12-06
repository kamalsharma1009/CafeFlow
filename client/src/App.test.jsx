import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import * as authService from './modules/auth/services/authService.js';
import { App } from './App.jsx';

vi.mock('./modules/auth/services/authService.js', () => ({
  loginRequest: vi.fn(),
  refreshSessionRequest: vi.fn(),
  logoutRequest: vi.fn(),
  logoutAllRequest: vi.fn(),
  fetchCurrentUserRequest: vi.fn(),
}));

describe('App Root Shell', () => {
  it('renders the interactive landing page at / for unauthenticated visitors and supports theme toggle', async () => {
    const user = userEvent.setup();
    authService.refreshSessionRequest.mockRejectedValueOnce({
      __isNormalizedApiError: true,
      status: 401,
      isUnauthorized: true,
      isNetworkError: false,
      message: 'Refresh token missing.',
    });

    render(<App />);

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /run your cafe, kitchen & inventory in/i })
      ).toBeInTheDocument();
    });

    const themeButton = screen.getByRole('button', { name: /switch to (dark|light) theme/i });
    const wasDark = document.documentElement.classList.contains('dark');
    await user.click(themeButton);
    expect(document.documentElement.classList.contains('dark')).toBe(!wasDark);
  });
});
