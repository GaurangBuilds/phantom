import { test, expect } from '@playwright/test';

test.describe('Main App', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('should load app shell after authentication', async ({ page }) => {
    await page.waitForSelector('[data-testid="app-shell"]', { timeout: 10000 });
    await expect(page.locator('[data-testid="server-list"]')).toBeVisible();
    await expect(page.locator('[data-testid="channel-list"]')).toBeVisible();
    await expect(page.locator('[data-testid="chat-area"]')).toBeVisible();
  });

  test('should display server list', async ({ page }) => {
    await page.waitForSelector('[data-testid="server-list"]');
    const serverList = page.locator('[data-testid="server-list"]');
    await expect(serverList).toBeVisible();
  });

  test('should display channel list when server selected', async ({ page }) => {
    await page.waitForSelector('[data-testid="server-list"]');
    await page.click('[data-testid="server-item"]:first-child');
    await expect(page.locator('[data-testid="channel-list"]')).toBeVisible();
  });

  test('should send and receive messages', async ({ page }) => {
    await page.waitForSelector('[data-testid="chat-area"]');
    const messageInput = page.locator('[data-testid="message-input"]');
    await messageInput.fill('Hello, Phantom!');
    await page.click('[data-testid="send-button"]');
    await expect(page.locator('text=Hello, Phantom!')).toBeVisible();
  });

  test('should open command palette with Ctrl+K', async ({ page }) => {
    await page.keyboard.press('Control+K');
    await expect(page.locator('[data-testid="command-palette"]')).toBeVisible();
  });

  test('should open emoji picker', async ({ page }) => {
    await page.click('[data-testid="emoji-button"]');
    await expect(page.locator('[data-testid="emoji-picker"]')).toBeVisible();
  });

  test('should toggle sidebar', async ({ page }) => {
    const sidebar = page.locator('[data-testid="server-list"]');
    await expect(sidebar).toBeVisible();
    await page.click('[data-testid="toggle-sidebar"]');
    await expect(sidebar).toBeHidden();
  });
});

test.describe('Voice & Video', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('should join voice channel', async ({ page }) => {
    await page.waitForSelector('[data-testid="voice-channel"]:first-child');
    await page.click('[data-testid="voice-channel"]:first-child');
    await expect(page.locator('[data-testid="voice-panel"]')).toBeVisible();
  });

  test('should toggle mute', async ({ page }) => {
    await page.click('[data-testid="voice-channel"]:first-child');
    await expect(page.locator('[data-testid="mute-button"]')).toBeVisible();
    await page.click('[data-testid="mute-button"]');
    await expect(page.locator('[data-testid="mute-button"][aria-label="Unmute"]')).toBeVisible();
  });

  test('should toggle deafen', async ({ page }) => {
    await page.click('[data-testid="voice-channel"]:first-child');
    await page.click('[data-testid="deafen-button"]');
    await expect(page.locator('[data-testid="deafen-button"][aria-label="Undeafen"]')).toBeVisible();
  });

  test('should start video', async ({ page }) => {
    await page.click('[data-testid="voice-channel"]:first-child');
    await page.click('[data-testid="video-button"]');
    await expect(page.locator('[data-testid="video-button"][aria-label="Stop Video"]')).toBeVisible();
  });

  test('should share screen', async ({ page }) => {
    await page.click('[data-testid="voice-channel"]:first-child');
    await page.click('[data-testid="screen-share-button"]');
  });
});

test.describe('Overlay', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('should toggle overlay with hotkey', async ({ page }) => {
    await page.keyboard.press('Control+Shift+`');
    await expect(page.locator('[data-testid="overlay"]')).toBeVisible();
    await page.keyboard.press('Control+Shift+`');
    await expect(page.locator('[data-testid="overlay"]')).toBeHidden();
  });

  test('should show voice widget in overlay', async ({ page }) => {
    await page.keyboard.press('Control+Shift+`');
    await expect(page.locator('[data-testid="overlay-voice-widget"]')).toBeVisible();
  });

  test('should minimize overlay', async ({ page }) => {
    await page.keyboard.press('Control+Shift+`');
    await page.click('[data-testid="overlay-minimize"]');
    await expect(page.locator('[data-testid="overlay-minimized"]')).toBeVisible();
  });
});

test.describe('Search', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('should open search with Ctrl+/', async ({ page }) => {
    await page.keyboard.press('Control+/');
    await expect(page.locator('[data-testid="search-bar"] input')).toBeFocused();
  });

  test('should filter servers', async ({ page }) => {
    await page.keyboard.press('Control+/');
    await page.fill('[data-testid="search-bar"] input', 'test');
    await expect(page.locator('[data-testid="search-results"]')).toBeVisible();
  });
});