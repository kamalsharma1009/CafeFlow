import { expect, test } from '@playwright/test';
import { setupMockCafeFlowApi } from './helpers/mockApi.js';

test.describe('Owner Layout Responsiveness, Cafe Profile & Branch Management', () => {
  test('supports desktop navigation, cafe profile updates, and branch CRUD', async ({ page }) => {
    await setupMockCafeFlowApi(page, { authenticated: true });

    await page.goto('/app');
    await expect(page.getByText(/Welcome, Aarav Sharma/i)).toBeVisible();

    // Verify planned module displays explicit placeholder screen in Advanced Mode
    await page.getByRole('link', { name: /Suppliers/i }).click();
    await expect(page.getByRole('heading', { name: 'Suppliers' })).toBeVisible();
    await expect(page.getByText(/not part of Phase 1/i)).toBeVisible();

    // Cafe Profile update
    await page.getByRole('link', { name: 'Cafe Profile', exact: true }).click();
    await expect(page.getByText('Brew & Co').first()).toBeVisible();
    await page.getByRole('button', { name: /edit cafe profile/i }).click();
    await page.getByLabel(/cafe name/i).fill('Brew & Co Specialty');
    await page.getByRole('button', { name: /save changes/i }).click();
    await expect(page.getByText('Cafe profile updated')).toBeVisible();

    // Branch creation, detail view, and editing
    await page.getByRole('link', { name: 'Branches' }).click();
    await expect(page.getByText('Main Branch').first()).toBeVisible();

    await page.getByRole('button', { name: /add branch/i }).click();
    await page.getByLabel(/branch name/i).fill('Koramangala');
    await page.getByLabel(/branch code/i).fill('KOR01');
    await page.getByRole('button', { name: /create branch/i }).click();
    await expect(page.getByText('Branch created')).toBeVisible();
    await expect(page.getByRole('cell', { name: 'KOR01' })).toBeVisible();

    // Inspect details of newly created branch
    const korRow = page.getByRole('row', { name: /Koramangala/i });
    await korRow.getByRole('link', { name: /details/i }).click();
    await expect(page.getByRole('heading', { name: 'Koramangala' })).toBeVisible();

    // Edit branch from detail page
    await page.getByRole('button', { name: /edit branch/i }).click();
    await page.getByLabel(/branch name/i).fill('Koramangala 4th Block');
    await page.getByRole('button', { name: /save changes/i }).click();
    await expect(page.getByRole('heading', { name: 'Koramangala 4th Block' })).toBeVisible();
  });

  test('renders mobile navigation drawer on small viewports', async ({ page }) => {
    await setupMockCafeFlowApi(page, { authenticated: true });
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto('/app');
    const menuBtn = page.getByRole('button', { name: /open navigation menu/i });
    await expect(menuBtn).toBeVisible();

    await menuBtn.click();
    const drawer = page.getByRole('dialog', { name: /mobile navigation/i });
    await expect(drawer).toBeVisible();

    await drawer.getByRole('link', { name: 'Branches' }).click();
    await expect(page).toHaveURL(/\/app\/branches$/);
    await expect(drawer).not.toBeVisible();
  });
});
