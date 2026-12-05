import { expect, test } from '@playwright/test';
import { setupMockCafeFlowApi } from './helpers/mockApi.js';

test.describe('Cafe Registration & Onboarding Flow', () => {
  test('completes 4-step cafe onboarding, allows editing from review, and enters workspace', async ({
    page,
  }) => {
    await setupMockCafeFlowApi(page, { authenticated: false });

    await page.goto('/register');
    await expect(page.getByText('Register Your Cafe on CafeFlow')).toBeVisible();

    // Step 1: Business
    await page.getByLabel(/cafe \/ restaurant name/i).fill('Third Wave Test Cafe');
    await page.getByRole('button', { name: /continue/i }).click();

    // Step 2: Main Branch
    await expect(page.getByText('Step 2: Main Branch Information')).toBeVisible();
    await page.getByLabel(/city/i).fill('Bengaluru');
    await page.getByRole('button', { name: /continue/i }).click();

    // Step 3: Owner
    await expect(page.getByText('Step 3: Primary Owner Account')).toBeVisible();
    await page.getByLabel(/owner full name/i).fill('Aarav Sharma');
    await page.getByLabel(/owner email/i).fill('aarav@thirdwave.in');
    await page.getByRole('textbox', { name: /^password/i }).fill('Password@123');
    await page.getByRole('textbox', { name: /confirm password/i }).fill('Password@123');
    await page.getByRole('button', { name: /continue/i }).click();

    // Step 4: Review & Edit Business name
    await expect(page.getByText('Step 4: Review & Submit')).toBeVisible();
    await page.getByRole('button', { name: /edit business/i }).click();
    await page.getByLabel(/cafe \/ restaurant name/i).fill('Third Wave Flagship');
    await page.getByRole('button', { name: /continue/i }).click();
    await page.getByRole('button', { name: /continue/i }).click();
    await page.getByRole('button', { name: /continue/i }).click();

    await expect(page.getByText('Third Wave Flagship')).toBeVisible();
    await page.getByRole('button', { name: /create cafe workspace/i }).click();

    await expect(page).toHaveURL(/\/app$/);
    await expect(page.getByText('Third Wave Flagship').first()).toBeVisible();
  });
});
