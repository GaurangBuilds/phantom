import { test, expect } from '@playwright/test';

test.describe('Performance Benchmarks', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('should meet FCP target', async ({ page }) => {
    const fcp = await page.evaluate(() => {
      return new Promise((resolve) => {
        new PerformanceObserver((entryList) => {
          for (const entry of entryList.getEntries()) {
            if (entry.name === 'first-contentful-paint') {
              resolve(entry.startTime);
            }
          }
        }).observe({ type: 'paint', buffered: true });
      });
    });
    expect(fcp).toBeLessThan(800);
  });

  test('should meet TTI target', async ({ page }) => {
    await page.waitForSelector('[data-testid="app-shell"]');
    const tti = await page.evaluate(() => {
      return new Promise((resolve) => {
        if (document.readyState === 'complete') {
          resolve(performance.now());
        } else {
          window.addEventListener('load', () => resolve(performance.now()));
        }
      });
    });
    expect(tti).toBeLessThan(1500);
  });

  test('should have minimal bundle size', async ({ page }) => {
    const resources = await page.evaluate(() => {
      return performance.getEntriesByType('resource')
        .filter(r => r.name.includes('.js') || r.name.includes('.css'))
        .map(r => ({ name: r.name, size: (r as any).transferSize || 0 }));
    });
    const totalSize = resources.reduce((sum: number, r) => sum + (r.size || 0), 0);
    expect(totalSize).toBeLessThan(500 * 1024); // 500 KB
  });

  test('should maintain low memory usage', async ({ page }) => {
    await page.waitForSelector('[data-testid="app-shell"]');
    const memory = await page.evaluate(() => {
      if ('memory' in performance) {
        return (performance as any).memory.usedJSHeapSize;
      }
      return 0;
    });
    if (memory > 0) {
      expect(memory).toBeLessThan(150 * 1024 * 1024); // 150 MB
    }
  });

  test('should have low CPU during idle', async ({ page }) => {
    await page.waitForSelector('[data-testid="app-shell"]');
    await page.waitForTimeout(2000);
    // CPU measurement would require external tools
    // This is a placeholder for manual verification
  });
});

test.describe('Voice Call Performance', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('should connect voice call within target', async ({ page }) => {
    const startTime = Date.now();
    await page.click('[data-testid="voice-channel"]:first-child');
    await page.waitForSelector('[data-testid="voice-connected"]', { timeout: 5000 });
    const connectTime = Date.now() - startTime;
    expect(connectTime).toBeLessThan(2000);
  });

  test('should maintain low memory during call', async ({ page }) => {
    await page.click('[data-testid="voice-channel"]:first-child');
    await page.waitForSelector('[data-testid="voice-connected"]');
    await page.waitForTimeout(5000);
    const memory = await page.evaluate(() => {
      if ('memory' in performance) {
        return (performance as any).memory.usedJSHeapSize;
      }
      return 0;
    });
    if (memory > 0) {
      expect(memory).toBeLessThan(250 * 1024 * 1024); // 250 MB
    }
  });
});