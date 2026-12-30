import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const brand = JSON.parse(
  readFileSync(path.join(process.cwd(), 'src', 'config', 'brand.json'), 'utf8'),
) as { name: string; nameDevanagari: string; tagline: string };
const en = JSON.parse(
  readFileSync(path.join(process.cwd(), 'src', 'i18n', 'locales', 'en-IN.json'), 'utf8'),
) as Record<string, string>;

const formatEn = (key: string) => en[key].replace(/\{appName\}/g, brand.name);

test('scaffold page renders brand config and light tokens', async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(formatEn('homeTitle'));
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toHaveText(en.homeH1);

  const lockup = page.getByTestId('home-lockup');
  await expect(lockup).toContainText(brand.name);
  await expect(lockup).toContainText(brand.nameDevanagari);
  await expect(page.locator('.home-tagline')).toHaveText(brand.tagline);
  await expect(page.getByTestId('home-trust-line')).toHaveText(en.homeTrustLine);

  // Production content ships empty, so Home shows the fixed re-check notice.
  const notice = page.getByTestId('home-recheck-notice');
  await expect(notice).toHaveCount(1);
  await expect(notice.locator('.recheck-copy')).toHaveText(en.recheckCopy);
  await expect(page.getByTestId('home-entry')).toHaveCount(0);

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
