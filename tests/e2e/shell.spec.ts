import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const brand = JSON.parse(
  readFileSync(path.join(process.cwd(), 'src', 'config', 'brand.json'), 'utf8'),
) as { name: string; nameDevanagari: string; tagline: string };
const en = JSON.parse(
  readFileSync(path.join(process.cwd(), 'src', 'i18n', 'locales', 'en-IN.json'), 'utf8'),
) as Record<string, string>;

function formatEn(key: string, vars: Record<string, string> = {}): string {
  const values: Record<string, string> = { appName: brand.name, ...vars };
  return en[key].replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name: string) =>
    name in values ? values[name] : match,
  );
}

const TRUST_LINE = 'Independent guide. Not a government website.';
const NOTICE_COPY =
  'Some details are being re-checked, so they are hidden until verified. Check the official source or come back later.';
const BANNED_TEXT = /UNVERIFIED|\bTODO\b|\bTBD\b|lorem|placeholder|coming soon/i;

const ROUTES: Array<{
  path: string;
  titleKey: string;
  current: string | null;
  notice: 'home' | 'feature' | null;
}> = [
  { path: '/', titleKey: 'homeTitle', current: 'Home', notice: 'home' },
  { path: '/checklist', titleKey: 'checklistTitle', current: null, notice: 'feature' },
  { path: '/cheque', titleKey: 'chequeTitle', current: null, notice: 'feature' },
  { path: '/schemes', titleKey: 'schemesTitle', current: null, notice: 'feature' },
  { path: '/about', titleKey: 'aboutTitle', current: 'About', notice: null },
];

async function expectShell(page: Page, current: string | null) {
  await expect(page.locator('header')).toHaveCount(1);
  await expect(page.locator('nav[aria-label="Primary"]')).toHaveCount(1);
  await expect(page.locator('main')).toHaveCount(1);
  await expect(page.locator('main#main')).toHaveCount(1);
  await expect(page.locator('footer')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveCount(1);
  expect(await page.locator('main main').count()).toBe(0);

  const headerPosition = await page
    .locator('header')
    .evaluate((el) => getComputedStyle(el).position);
  expect(['static', 'relative']).toContain(headerPosition);

  const brandLink = page.getByTestId('brand-link');
  await expect(brandLink).toHaveAttribute('href', '/');
  await expect(brandLink).toHaveAttribute(
    'aria-label',
    formatEn('brandHomeLabel', { appName: brand.name, home: en.navHome }),
  );
  await expect(brandLink.locator('svg')).toHaveCount(1);
  await expect(brandLink.locator('svg')).toHaveAttribute('aria-hidden', 'true');
  await expect(brandLink.locator('.brand-wordmark')).toHaveText(brand.name);
  const brandStyle = await brandLink.locator('.brand-wordmark').evaluate((el) => {
    const style = getComputedStyle(el);
    return { family: style.fontFamily, weight: style.fontWeight, width: el.getBoundingClientRect().width };
  });
  expect(brandStyle.family).toContain('Newsreader');
  expect(Number(brandStyle.weight)).toBe(600);
  expect(brandStyle.width).toBeGreaterThanOrEqual(88);

  const nav = page.locator('nav[aria-label="Primary"]');
  const home = nav.getByRole('link', { name: en.navHome, exact: true });
  const about = nav.getByRole('link', { name: en.navAbout, exact: true });
  await expect(home).toHaveAttribute('href', '/');
  await expect(about).toHaveAttribute('href', '/about');

  for (const link of [home, about]) {
    const box = await link.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.width).toBeGreaterThanOrEqual(44);
  }

  const currentLinks = await nav.locator('a[aria-current="page"]').allTextContents();
  expect(currentLinks).toEqual(current ? [current] : []);
  if (current) {
    const active = nav.getByRole('link', { name: current, exact: true });
    await expect(active).toHaveAttribute('aria-current', 'page');
  }

  const footer = page.locator('footer');
  await expect(footer.getByTestId('trust-line')).toHaveText(TRUST_LINE);
  await expect(footer.getByRole('link', { name: en.navAbout, exact: true })).toHaveAttribute(
    'href',
    '/about',
  );
  await expect(
    footer.getByRole('link', { name: en.footerReportCorrection, exact: true }),
  ).toHaveAttribute('href', '/about#corrections');
  await expect(footer.locator('a[href^="mailto:"]')).toHaveCount(0);
  expect(await footer.innerText()).not.toContain('@');

  await expect(page.locator('input, textarea, select')).toHaveCount(0);
  await expect(page.locator('[data-theme]')).toHaveCount(0);

  const bodyText = await page.locator('body').innerText();
  expect(bodyText).not.toMatch(BANNED_TEXT);
  expect(bodyText).not.toMatch(/\b(search|share|install app|theme toggle|login|hamburger)\b/i);

  const theme = await page.evaluate(() => ({
    background: getComputedStyle(document.body).backgroundColor,
    color: getComputedStyle(document.body).color,
    colorScheme: getComputedStyle(document.documentElement).colorScheme,
  }));
  expect(theme.background).toBe('rgb(247, 245, 239)');
  expect(theme.color).toBe('rgb(22, 35, 59)');
  expect(theme.colorScheme).toBe('light');

  await expect(page.locator('#banner-region')).toHaveCount(1);
}

async function expectSkipLink(page: Page) {
  await page.keyboard.press('Tab');
  const skip = page.getByTestId('skip-link');
  await expect(skip).toBeFocused();
  await expect(skip).toHaveText('Skip to content');
  const box = await skip.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.height).toBeGreaterThanOrEqual(44);
  const zIndex = await skip.evaluate((el) => getComputedStyle(el).zIndex);
  expect(zIndex).toBe('60');

  await page.keyboard.press('Enter');
  await expect(page.locator('main#main')).toBeFocused();
}

for (const route of ROUTES) {
  test(`${route.path} renders the global shell`, async ({ page }) => {
    const response = await page.goto(route.path);
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(formatEn(route.titleKey));
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await expectShell(page, route.current);

    const featureNotice = page.getByTestId('recheck-notice');
    if (route.notice === 'feature') {
      await expect(featureNotice).toHaveCount(1);
      await expect(featureNotice.locator('.recheck-copy')).toHaveText(NOTICE_COPY);
      const homeLink = featureNotice.getByRole('link', { name: en.navHome, exact: true });
      await expect(homeLink).toHaveAttribute('href', '/');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Being re-checked');
    } else {
      await expect(featureNotice).toHaveCount(0);
    }

    if (route.notice === 'home') {
      const homeNotice = page.getByTestId('home-recheck-notice');
      await expect(homeNotice).toHaveCount(1);
      await expect(homeNotice.locator('.recheck-copy')).toHaveText(NOTICE_COPY);
      await expect(homeNotice.locator('a')).toHaveCount(0);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.homeH1);
      await expect(page.getByTestId('home-entry')).toHaveCount(0);
      await expect(page.getByTestId('home-trust-line')).toHaveText(TRUST_LINE);
      await expect(page.getByTestId('home-how-link')).toHaveAttribute(
        'href',
        '/about#verification',
      );
    }

    if (route.path === '/about') {
      await expect(page.locator('#corrections')).toHaveCount(1);
      await expect(page.getByRole('heading', { level: 1 })).toContainText(
        formatEn('aboutHeading'),
      );
    }

    await expectSkipLink(page);
  });
}

for (const unknownPath of ['/random-path', '/schemes/pm-internship']) {
  test(`unknown path ${unknownPath} falls back to Home content`, async ({ page }) => {
    const response = await page.goto(unknownPath);
    expect(response?.status()).toBe(404);
    await expect(page).toHaveTitle(formatEn('homeTitle'));
    await expectShell(page, null);
    await expect(page.getByTestId('recheck-notice')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.homeH1);
    await expect(page.getByTestId('home-lockup')).toContainText(brand.name);
    await expect(page.locator('.home-tagline')).toHaveText(brand.tagline);
    await expect(page.getByTestId('home-recheck-notice')).toHaveCount(1);
    await expect(page.getByTestId('not-found-home-link')).toHaveAttribute('href', '/');
    await expect(page.getByTestId('home-entry')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).not.toContainText('Scheme decoder');
  });
}

test('footer corrections link opens the About corrections section', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Report a correction', exact: true }).click();
  await expect(page).toHaveURL(/\/about\/?#corrections$/);
  await expect(page.locator('#corrections')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Report a correction' })).toBeVisible();
});

test.describe('320px reflow', () => {
  test.use({ viewport: { width: 320, height: 568 } });

  for (const route of ROUTES) {
    test(`${route.path} has no horizontal overflow and header wraps to two rows`, async ({
      page,
    }) => {
      const response = await page.goto(route.path);
      expect(response?.status()).toBe(200);

      const overflow = await page.evaluate(() => ({
        doc: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
        inner: window.innerWidth,
      }));
      expect(overflow.doc).toBeLessThanOrEqual(overflow.inner);
      expect(overflow.body).toBeLessThanOrEqual(overflow.inner);

      const brandBox = await page.getByTestId('brand-link').boundingBox();
      const navBox = await page.locator('nav[aria-label="Primary"]').boundingBox();
      expect(brandBox).not.toBeNull();
      expect(navBox).not.toBeNull();
      expect(navBox!.y).toBeGreaterThanOrEqual(brandBox!.y + brandBox!.height - 1);

      const markBox = await page.locator('.brand-mark').boundingBox();
      const wordmarkBox = await page.locator('.brand-wordmark').boundingBox();
      expect(markBox).not.toBeNull();
      expect(markBox!.height).toBeGreaterThanOrEqual(28);
      expect(markBox!.width).toBeGreaterThanOrEqual(28);
      expect(wordmarkBox).not.toBeNull();
      expect(wordmarkBox!.width).toBeGreaterThanOrEqual(88);

      for (const link of await page
        .locator('nav[aria-label="Primary"] a, footer a')
        .all()) {
        const box = await link.boundingBox();
        expect(box).not.toBeNull();
        expect(box!.height).toBeGreaterThanOrEqual(44);
      }
    });
  }
});
