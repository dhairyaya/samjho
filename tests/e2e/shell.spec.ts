import { test, expect, type Page } from '@playwright/test';

const TRUST_LINE = 'Independent guide. Not a government website.';
const NOTICE_COPY =
  'Some details are being re-checked, so they are hidden until verified. Check the official source or come back later.';
const BANNED_TEXT = /UNVERIFIED|\bTODO\b|\bTBD\b|lorem|placeholder|coming soon/i;

const ROUTES = [
  {
    path: '/',
    title: 'Home — Samjho',
    current: 'Home',
    notice: false,
  },
  {
    path: '/checklist',
    title: 'First bank account checklist — Samjho',
    current: null,
    notice: true,
  },
  {
    path: '/cheque',
    title: 'Cheque walkthrough — Samjho',
    current: null,
    notice: true,
  },
  {
    path: '/schemes',
    title: 'Scheme decoder — Samjho',
    current: null,
    notice: true,
  },
  {
    path: '/about',
    title: 'About — Samjho',
    current: 'About',
    notice: false,
  },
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

  const brand = page.getByTestId('brand-link');
  await expect(brand).toHaveAttribute('href', '/');
  await expect(brand).toHaveAttribute('aria-label', 'Samjho — Home');
  await expect(brand.locator('svg')).toHaveCount(1);
  await expect(brand.locator('svg')).toHaveAttribute('aria-hidden', 'true');
  await expect(brand.locator('.brand-wordmark')).toHaveText('Samjho');
  const brandStyle = await brand.locator('.brand-wordmark').evaluate((el) => {
    const style = getComputedStyle(el);
    return { family: style.fontFamily, weight: style.fontWeight, width: el.getBoundingClientRect().width };
  });
  expect(brandStyle.family).toContain('Newsreader');
  expect(Number(brandStyle.weight)).toBe(600);
  expect(brandStyle.width).toBeGreaterThanOrEqual(88);

  const nav = page.locator('nav[aria-label="Primary"]');
  const home = nav.getByRole('link', { name: 'Home', exact: true });
  const about = nav.getByRole('link', { name: 'About', exact: true });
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
  await expect(footer.getByRole('link', { name: 'About', exact: true })).toHaveAttribute(
    'href',
    '/about',
  );
  await expect(
    footer.getByRole('link', { name: 'Report a correction', exact: true }),
  ).toHaveAttribute('href', '/about#corrections');
  await expect(footer.locator('a[href^="mailto:"]')).toHaveCount(0);
  expect(await footer.innerText()).not.toContain('@');

  await expect(page.locator('input, textarea, select')).toHaveCount(0);
  await expect(page.locator('[data-theme]')).toHaveCount(0);

  const bodyText = await page.locator('body').innerText();
  expect(bodyText).not.toMatch(BANNED_TEXT);
  expect(bodyText).not.toMatch(/\b(search|share|install app|theme toggle|account|login|hamburger)\b/i);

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
    await expect(page).toHaveTitle(route.title);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await expectShell(page, route.current);

    const notice = page.getByTestId('recheck-notice');
    if (route.notice) {
      await expect(notice).toHaveCount(1);
      await expect(notice.locator('.recheck-copy')).toHaveText(NOTICE_COPY);
      const homeLink = notice.getByRole('link', { name: 'Home', exact: true });
      await expect(homeLink).toHaveAttribute('href', '/');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Being re-checked');
    } else {
      await expect(notice).toHaveCount(0);
    }

    if (route.path === '/about') {
      await expect(page.locator('#corrections')).toHaveCount(1);
      await expect(page.getByRole('heading', { level: 1 })).toContainText('About Samjho');
    }

    await expectSkipLink(page);
  });
}

for (const unknownPath of ['/random-path', '/schemes/pm-internship']) {
  test(`unknown path ${unknownPath} falls back to Home content`, async ({ page }) => {
    const response = await page.goto(unknownPath);
    expect(response?.status()).toBe(404);
    await expect(page).toHaveTitle('Home — Samjho');
    await expectShell(page, null);
    await expect(page.getByTestId('recheck-notice')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Samjho');
    await expect(page.getByText('Samjho. Check. Then go.')).toBeVisible();
    await expect(page.getByTestId('not-found-home-link')).toHaveAttribute('href', '/');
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
