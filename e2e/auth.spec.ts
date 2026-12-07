import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should show landing page when not authenticated', async ({ page }) => {
    await expect(page.locator('text=Phantom')).toBeVisible();
    await expect(page.locator('text=Loading...')).toBeVisible();
  });

  test('should allow user to sign up', async ({ page }) => {
    await page.click('text=Sign Up');
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator('input[placeholder*="username"]')).toBeVisible();
  });

  test('should allow user to sign in', async ({ page }) => {
    await page.click('text=Sign In');
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
  });

  test('should show OAuth options', async ({ page }) => {
    await page.click('text=Sign Up');
    await expect(page.locator('text=Continue with GitHub')).toBeVisible();
    await expect(page.locator('text=Continue with Google')).toBeVisible();
    await expect(page.locator('text=Continue with Discord')).toBeVisible();
  });
});

test.describe('Protected Routes', () => {
  test('should redirect to sign in when accessing app without auth', async ({ page }) => {
    await page.goto('/app');
    await expect(page.locator('text=Sign In')).toBeVisible();
  });
});