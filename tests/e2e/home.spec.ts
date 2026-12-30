import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const brand = JSON.parse(
  readFileSync(path.join(process.cwd(), 'src', 'config', 'brand.json'), 'utf8'),
) as { name: string; nameDevanagari: string; tagline: string };
const en = JSON.parse(
  readFileSync(path.join(process.cwd(), 'src', 'i18n', 'locales', 'en-IN.json'), 'utf8'),
) as Record<string, string>;

const BANNED_TEXT = /UNVERIFIED|\bTODO\b|\bTBD\b|lorem|placeholder|coming soon/i;
const COUNTS = /\b\d+\s+(?:schemes|fields|steps|cards|sources|clips|items)\b|\b\d+\s+of\s+\d+\b/i;

type HomeState = { available?: string[]; fail?: boolean };

async function installHomeState(page: Page, state: HomeState) {
  await page.addInitScript((value) => {
    (
      window as unknown as { __SAMJHO_TEST_HOME_STATE__?: unknown }
    ).__SAMJHO_TEST_HOME_STATE__ = value;
  }, state);
}

function expectedEntries(ids: string[]) {
  const all: Record<string, { href: string; title: string; summary: string; get: string }> = {
    checklist: {
      href: '/checklist',
      title: en.checklistHeading,
      summary: en.homeChecklistOneLiner,
      get: en.homeChecklistWhatYouGet,
    },
    cheque: {
      href: '/cheque',
      title: en.chequeHeading,
      summary: en.homeChequeOneLiner,
      get: en.homeChequeWhatYouGet,
    },
    schemes: {
      href: '/schemes',
      title: en.schemesHeading,
      summary: en.homeSchemesOneLiner,
      get: en.homeSchemesWhatYouGet,
    },
  };
  return ids.map((id, index) => ({
    id,
    numeral: String(index + 1).padStart(2, '0'),
    ...all[id],
  }));
}

test('production Home hides entries and shows intro, trust line, notice and how-we-check', async ({
  page,
}) => {
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.homeH1);
  await expect(page.getByTestId('home-lockup')).toContainText(brand.name);
  await expect(page.getByTestId('home-lockup')).toContainText(brand.nameDevanagari);
  await expect(page.locator('.home-tagline')).toHaveText(brand.tagline);
  await expect(page.getByTestId('home-trust-line')).toHaveText(en.homeTrustLine);
  await expect(page.getByTestId('home-features')).toHaveCount(0);
  await expect(page.getByTestId('home-entry')).toHaveCount(0);
  await expect(page.getByTestId('recheck-notice')).toHaveCount(0);

  const notice = page.getByTestId('home-recheck-notice');
  await expect(notice).toHaveCount(1);
  await expect(notice.locator('.recheck-copy')).toHaveText(en.recheckCopy);
  await expect(notice.locator('a')).toHaveCount(0);

  await expect(page.getByTestId('home-how-we-check')).toHaveCount(1);
  await expect(page.locator('#home-how-heading')).toHaveText(en.homeHowWeCheckHeading);
  await expect(page.locator('.home-how__body')).toHaveText(en.homeHowWeCheckBody);
  await expect(page.getByTestId('home-how-link')).toHaveText(en.homeHowWeCheckLink);
  await expect(page.getByTestId('home-how-link')).toHaveAttribute(
    'href',
    '/about#verification',
  );
  await expect(page.locator('main input, main textarea, main select, main button')).toHaveCount(0);

  const bodyText = await page.locator('main').innerText();
  expect(bodyText).not.toMatch(BANNED_TEXT);
  expect(bodyText).not.toMatch(COUNTS);
  expect(bodyText).not.toMatch(/newsletter|testimonial|install prompt|coming soon/i);
});

test('Home intro, trust line and notice render without JavaScript and without loading chrome', async ({
  browser,
}) => {
  const baseURL = (test.info().project.use.baseURL as string | undefined) ?? 'http://localhost:4173';
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.homeH1);
  await expect(page.getByTestId('home-trust-line')).toHaveText(en.homeTrustLine);
  await expect(page.getByTestId('home-recheck-notice')).toHaveCount(1);
  await expect(page.getByTestId('home-how-we-check')).toHaveCount(1);
  await expect(page.locator('footer')).toHaveCount(1);
  await expect(page.locator('main button, main input, main select, main textarea')).toHaveCount(0);
  const bodyText = await page.locator('body').innerText();
  expect(bodyText).not.toMatch(/skeleton|spinner|loading/i);
  await context.close();
});

test('normal Home renders three entries in fixed order with decorative numerals and one link each', async ({
  page,
}) => {
  await installHomeState(page, {
    available: ['checklist', 'cheque', 'schemes'],
  });
  await page.goto('/');
  const entries = page.getByTestId('home-entry');
  await expect(entries).toHaveCount(3);
  await expect(page.getByTestId('home-recheck-notice')).toHaveCount(0);
  await expect(page.getByTestId('home-features')).toHaveCount(1);

  const expected = expectedEntries(['checklist', 'cheque', 'schemes']);
  for (let index = 0; index < expected.length; index += 1) {
    const entry = entries.nth(index);
    const item = expected[index];
    await expect(entry).toHaveAttribute('data-feature', item.id);
    await expect(entry).toHaveAttribute('href', item.href);
    await expect(entry.locator('.home-feature__num')).toHaveText(item.numeral);
    await expect(entry.locator('.home-feature__num')).toHaveAttribute('aria-hidden', 'true');
    await expect(entry.locator('svg')).toHaveAttribute('aria-hidden', 'true');
    await expect(entry.locator('h2')).toHaveText(item.title);
    await expect(entry.locator('.home-feature__summary')).toHaveText(item.summary);
    await expect(entry.locator('.home-feature__get')).toHaveText(item.get);
    const listItem = entry.locator('xpath=..');
    expect(await listItem.locator('a').count()).toBe(1);
    expect(await entry.locator('a').count()).toBe(0);
    await expect(entry.locator('button, input, select, textarea')).toHaveCount(0);

    const box = await entry.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThanOrEqual(96);
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.width).toBeGreaterThanOrEqual(44);
  }

  const listItems = page.locator('.home-features > li');
  await expect(listItems).toHaveCount(3);

  await expect(page.locator('#home-how-heading')).toHaveText(en.homeHowWeCheckHeading);
  await expect(page.locator('.home-how__body')).toHaveText(en.homeHowWeCheckBody);
  await expect(page.getByTestId('home-trust-line')).toHaveText(en.homeTrustLine);

  const bodyText = await page.locator('main').innerText();
  expect(bodyText).not.toMatch(BANNED_TEXT);
  expect(bodyText).not.toMatch(COUNTS);
});

for (const available of [
  ['checklist', 'schemes'],
  ['checklist', 'cheque'],
  ['cheque', 'schemes'],
  ['checklist'],
  ['cheque'],
  ['schemes'],
]) {
  test(`partial Home re-packs numerals for available features only: ${available.join('+')}`, async ({
    page,
  }) => {
    await installHomeState(page, { available });
    await page.goto('/');
    const entries = page.getByTestId('home-entry');
    await expect(entries).toHaveCount(available.length);
    const expected = expectedEntries(available);
    for (let index = 0; index < expected.length; index += 1) {
      const entry = entries.nth(index);
      await expect(entry).toHaveAttribute('data-feature', expected[index].id);
      await expect(entry.locator('.home-feature__num')).toHaveText(expected[index].numeral);
      await expect(entry.locator('h2')).toHaveText(expected[index].title);
    }
    await expect(page.getByTestId('home-how-we-check')).toHaveCount(1);
    await expect(page.getByTestId('home-recheck-notice')).toHaveCount(0);

    const hiddenTitles = expectedEntries(
      ['checklist', 'cheque', 'schemes'].filter((id) => !available.includes(id)),
    );
    const mainText = await page.locator('main').innerText();
    for (const hidden of hiddenTitles) {
      expect(mainText).not.toContain(hidden.title);
    }
  });
}

test('error state fails closed to the same empty Home with the shell intact', async ({ page }) => {
  await installHomeState(page, { fail: true });
  await page.goto('/');
  await expect(page.getByTestId('home-entry')).toHaveCount(0);
  await expect(page.getByTestId('home-features')).toHaveCount(0);
  await expect(page.getByTestId('home-recheck-notice')).toHaveCount(1);
  await expect(page.getByTestId('home-recheck-notice').locator('.recheck-copy')).toHaveText(
    en.recheckCopy,
  );
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.homeH1);
  await expect(page.getByTestId('home-trust-line')).toHaveText(en.homeTrustLine);
  await expect(page.getByTestId('home-how-we-check')).toHaveCount(1);
  await expect(page.locator('header')).toHaveCount(1);
  await expect(page.locator('nav[aria-label="Primary"]')).toHaveCount(1);
  await expect(page.locator('footer')).toHaveCount(1);
  const bodyText = await page.locator('main').innerText();
  expect(bodyText).not.toMatch(/stack|exception|error code|trace/i);
});

test('keyboard and pointer reach each feature in one activation', async ({ page }) => {
  await installHomeState(page, {
    available: ['checklist', 'cheque', 'schemes'],
  });

  for (const target of ['checklist', 'cheque', 'schemes']) {
    await page.goto('/');
    const entry = page.locator(`[data-testid="home-entry"][data-feature="${target}"]`);
    await expect(entry).toHaveCount(1);
    await Promise.all([page.waitForURL(new RegExp(`/${target}/?$`)), entry.click()]);
    expect(new URL(page.url()).pathname.replace(/\/$/, '')).toBe(`/${target}`);
  }

  await page.goto('/');
  await expect(page.getByTestId('home-entry')).toHaveCount(3);
  for (let index = 0; index < 5; index += 1) {
    await page.keyboard.press('Tab');
  }
  const firstEntry = page.getByTestId('home-entry').first();
  await expect(firstEntry).toBeFocused();
  const focusStyle = await firstEntry.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      outlineStyle: style.outlineStyle,
      outlineWidth: style.outlineWidth,
      outlineColor: style.outlineColor,
    };
  });
  expect(focusStyle.outlineStyle).toBe('solid');
  expect(focusStyle.outlineWidth).toBe('3px');
  expect(focusStyle.outlineColor).toBe('rgb(11, 99, 206)');
  await Promise.all([page.waitForURL(/\/checklist\/?$/), page.keyboard.press('Enter')]);
  expect(new URL(page.url()).pathname.replace(/\/$/, '')).toBe('/checklist');
});

test.describe('320px Home with feature entries', () => {
  test.use({ viewport: { width: 320, height: 568 } });

  test('entries reflow without horizontal overflow and keep full-entry targets', async ({
    page,
  }) => {
    await installHomeState(page, {
      available: ['checklist', 'cheque', 'schemes'],
    });
    await page.goto('/');
    await expect(page.getByTestId('home-entry')).toHaveCount(3);
    const overflow = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
      inner: window.innerWidth,
    }));
    expect(overflow.doc).toBeLessThanOrEqual(overflow.inner);
    expect(overflow.body).toBeLessThanOrEqual(overflow.inner);

    for (const entry of await page.getByTestId('home-entry').all()) {
      const box = await entry.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(overflow.inner);
      expect(box!.height).toBeGreaterThanOrEqual(96);
      expect(box!.width).toBeGreaterThanOrEqual(44);
    }
    const howLinkBox = await page.getByTestId('home-how-link').boundingBox();
    expect(howLinkBox).not.toBeNull();
    expect(howLinkBox!.height).toBeGreaterThanOrEqual(44);
  });
});
