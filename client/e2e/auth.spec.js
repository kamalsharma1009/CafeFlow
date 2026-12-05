import { expect, test } from '@playwright/test';
import { setupMockCafeFlowApi } from './helpers/mockApi.js';

test.describe('Authentication & Protected Navigation', () => {
  test('redirects unauthenticated users, handles login errors, preserves destination, and logs out', async ({
    page,
  }) => {
    await setupMockCafeFlowApi(page, { authenticated: false });

    // Unauthenticated navigation to protected route redirects to /login
    await page.goto('/app/branches');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText('Sign in to CafeFlow')).toBeVisible();

    // Incorrect credentials show backend error
    await page.getByLabel(/email address/i).fill('aarav@brewco.in');
    await page.getByLabel(/password/i, { exact: false }).first().fill('WrongPass');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByText('Invalid email or password.')).toBeVisible();

    // Valid credentials redirect to preserved destination (/app/branches)
    await page.getByLabel(/password/i, { exact: false }).first().fill('Password@123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/app\/branches$/);
    await expect(page.getByRole('heading', { name: 'Branches' })).toBeVisible();

    // Authenticated user visiting /login redirects away to /app
    await page.goto('/login');
    await expect(page).toHaveURL(/\/app$/);
    await expect(page.getByText(/Welcome, Aarav Sharma/i)).toBeVisible();

    // Logout returns user to /login
    await page.getByRole('button', { name: /open user menu/i }).click();
    await page.getByRole('menuitem', { name: 'Log out', exact: true }).click();
    await expect(page).toHaveURL(/\/login$/);
  });
});
