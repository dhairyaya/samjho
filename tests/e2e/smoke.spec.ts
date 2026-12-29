import { test, expect } from '@playwright/test';

test('scaffold page renders brand config and light tokens', async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle('Home — Samjho');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toContainText('Samjho');
  await expect(heading).toContainText('समझो');
  await expect(page.getByText('Samjho. Check. Then go.')).toBeVisible();

  const theme = await page.evaluate(() => ({
    background: getComputedStyle(document.body).backgroundColor,
    color: getComputedStyle(document.body).color,
    themeAttr: document.documentElement.getAttribute('data-theme'),
    colorScheme: getComputedStyle(document.documentElement).colorScheme,
  }));
  expect(theme.background).toBe('rgb(247, 245, 239)');
  expect(theme.color).toBe('rgb(22, 35, 59)');
  expect(theme.themeAttr).toBeNull();
  expect(theme.colorScheme).toBe('light');

  const preloads = page.locator('link[rel="preload"][as="font"]');
  await expect(preloads).toHaveCount(1);
  await expect(preloads).toHaveAttribute('href', '/fonts/newsreader-600-latin.woff2');

  const fontReady = await page.evaluate(async () => {
    await document.fonts.ready;
    return {
      newsreader: document.fonts.check('600 24px Newsreader'),
      devanagari: document.fonts.check('600 24px "Noto Serif Devanagari"'),
    };
  });
  expect(fontReady.newsreader).toBe(true);
  expect(fontReady.devanagari).toBe(true);
});
