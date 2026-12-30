import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';

type FixtureBundle = {
  _fixture: string;
  verified: boolean;
  hiReviewedBy: string | null;
  dictionary: Record<string, string>;
};

const brand = JSON.parse(
  readFileSync(path.join(process.cwd(), 'src', 'config', 'brand.json'), 'utf8'),
) as { name: string; nameDevanagari: string; tagline: string };
const en = JSON.parse(
  readFileSync(path.join(process.cwd(), 'src', 'i18n', 'locales', 'en-IN.json'), 'utf8'),
) as Record<string, string>;
const FI = JSON.parse(
  readFileSync(
    path.join(process.cwd(), 'tests', 'fixtures', 'hindi-reviewed-bundle.json'),
    'utf8',
  ),
) as FixtureBundle;

function format(template: string, vars: Record<string, string>): string {
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name: string) =>
    name in vars ? vars[name] : match,
  );
}

function enFormat(key: string, vars: Record<string, string> = {}): string {
  return format(en[key], { appName: brand.name, tagline: brand.tagline, ...vars });
}

function fiFormat(key: string, vars: Record<string, string> = {}): string {
  return format(FI.dictionary[key], {
    appName: brand.name,
    tagline: brand.tagline,
    ...vars,
  });
}

const HI_LANGUAGE = FI.dictionary.languageHindi;
const EN_BRAND_HOME = enFormat('brandHomeLabel', { home: en.navHome });
const HI_BRAND_HOME = format(FI.dictionary.brandHomeLabel, {
  appName: brand.nameDevanagari,
  home: FI.dictionary.navHome,
});

async function installHiBundle(page: Page, bundle: unknown) {
  await page.addInitScript((value) => {
    (
      window as unknown as { __SAMJHO_TEST_HI_BUNDLE__?: unknown }
    ).__SAMJHO_TEST_HI_BUNDLE__ = value;
  }, bundle);
}

async function installHomeState(page: Page, available: string[]) {
  await page.addInitScript((value) => {
    (
      window as unknown as { __SAMJHO_TEST_HOME_STATE__?: unknown }
    ).__SAMJHO_TEST_HOME_STATE__ = { available: value };
  }, available);
}

test.describe('language gate without a reviewed Hindi bundle', () => {
  test('production build renders no language toggle on any route', async ({ page }) => {
    for (const routePath of ['/', '/checklist', '/cheque', '/schemes', '/about']) {
      await page.goto(routePath);
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(page.getByTestId('language-toggle')).toHaveCount(0);
      await expect(page.getByRole('group', { name: en.languageGroupLabel })).toHaveCount(0);
      await expect(page.getByRole('button', { name: HI_LANGUAGE })).toHaveCount(0);
      await expect(page.getByTestId('language-status')).toHaveText('');
    }
  });

  test('stored hi-IN renders en-IN when no reviewed bundle ships and is not auto-cleared', async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.addInitScript(() => {
      try {
        window.localStorage.setItem('samjho:lang', 'hi-IN');
      } catch {
        // Storage can be unavailable in some contexts.
      }
    });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByTestId('language-toggle')).toHaveCount(0);
    await expect(page.getByTestId('brand-link')).toHaveAttribute('aria-label', EN_BRAND_HOME);
    await expect(page.locator('.brand-wordmark')).toHaveText(brand.name);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.homeH1);
    expect(await page.evaluate(() => localStorage.getItem('samjho:lang'))).toBe('hi-IN');
    await context.close();
  });

  test('fixture bundle is ignored when browser automation is not driving the page', async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.addInitScript((value) => {
      Object.defineProperty(navigator, 'webdriver', {
        configurable: true,
        get: () => false,
      });
      (
        window as unknown as { __SAMJHO_TEST_HI_BUNDLE__?: unknown }
      ).__SAMJHO_TEST_HI_BUNDLE__ = value;
    }, FI);
    await page.goto('/');
    await expect(page.getByTestId('language-toggle')).toHaveCount(0);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('.brand-wordmark')).toHaveText(brand.name);
    await context.close();
  });

  test('toggle stays hidden for unverified, unreviewed, or incomplete Hindi bundles', async ({
    browser,
  }) => {
    const incomplete = { ...FI.dictionary };
    delete (incomplete as Record<string, string>).homeH1;
    const invalidBundles: unknown[] = [
      { ...FI, verified: false },
      { ...FI, hiReviewedBy: null },
      { ...FI, hiReviewedBy: '' },
      { ...FI, hiReviewedBy: '[Real Name]' },
      { ...FI, dictionary: { ...FI.dictionary, homeTitle: '' } },
      { ...FI, dictionary: incomplete },
      { ...FI, dictionary: null },
    ];

    for (const bundle of invalidBundles) {
      const context = await browser.newContext();
      const page = await context.newPage();
      await installHiBundle(page, bundle);
      await page.goto('/');
      await expect(page.getByTestId('language-toggle')).toHaveCount(0);
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(page.getByTestId('brand-link')).toHaveAttribute('aria-label', EN_BRAND_HOME);
      await expect(page.locator('.brand-wordmark')).toHaveText(brand.name);
      await context.close();
    }
  });

  test('absent or invalid samjho:lang falls back to en-IN when a bundle is available', async ({
    browser,
  }) => {
    for (const stored of ['fr-FR', 'hi', 'en', '', null]) {
      const context = await browser.newContext();
      const page = await context.newPage();
      if (stored !== null) {
        await page.addInitScript((value) => {
          try {
            window.localStorage.setItem('samjho:lang', value);
          } catch {
            // Storage can be unavailable in some contexts.
          }
        }, stored);
      }
      await installHiBundle(page, FI);
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(page.getByTestId('language-toggle')).toBeVisible();
      await expect(page.getByRole('button', { name: 'English' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await expect(page.getByRole('button', { name: HI_LANGUAGE })).toHaveAttribute(
        'aria-pressed',
        'false',
      );
      await expect(page.getByTestId('brand-link')).toHaveAttribute('aria-label', EN_BRAND_HOME);
      await expect(page.locator('.brand-wordmark')).toHaveText(brand.name);
      await expect(page.locator('.home-tagline')).toHaveText(brand.tagline);
      if (stored !== null) {
        expect(await page.evaluate(() => localStorage.getItem('samjho:lang'))).toBe(stored);
      } else {
        expect(await page.evaluate(() => localStorage.getItem('samjho:lang'))).toBeNull();
      }
      await context.close();
    }
  });
});

test('reviewed Hindi bundle swaps in place, preserves state, stops audio and persists samjho:lang', async ({
  page,
}) => {
  await installHiBundle(page, FI);
  await page.goto('/');

  const toggle = page.getByTestId('language-toggle');
  await expect(toggle).toBeVisible();
  await expect(page.getByRole('group', { name: en.languageGroupLabel })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page).toHaveTitle(enFormat('homeTitle'));
  await expect(page.getByTestId('brand-link')).toHaveAttribute('aria-label', EN_BRAND_HOME);
  await expect(page.locator('.brand-wordmark')).toHaveText(brand.name);
  await expect(page.locator('.home-tagline')).toHaveText(brand.tagline);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.homeH1);
  await expect(page.getByTestId('home-trust-line')).toHaveText(en.homeTrustLine);
  await expect(page.getByTestId('language-status')).toHaveText('');
  await expect(toggle).toHaveAttribute('role', 'group');
  await expect(toggle).toHaveAttribute('aria-label', en.languageGroupLabel);

  await page.evaluate(() => {
    const w = window as unknown as { __sameDocument?: string; __audioStops?: number };
    w.__sameDocument = 'kept';
    w.__audioStops = 0;
    document.addEventListener('samjho-audio-stop', () => {
      w.__audioStops = (w.__audioStops ?? 0) + 1;
    });
  });

  // Keyboard path: skip link, brand, Home, About, English, Hindi.
  for (let index = 0; index < 6; index += 1) {
    await page.keyboard.press('Tab');
  }
  const hindi = page.getByRole('button', { name: HI_LANGUAGE });
  await expect(hindi).toBeFocused();
  const focusStyle = await hindi.evaluate((element) => {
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

  await page.keyboard.press('Enter');

  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  await expect(hindi).toBeFocused();
  await expect(hindi).toHaveAttribute('aria-pressed', 'true');
  const english = page.getByRole('button', { name: 'English' });
  await expect(english).toHaveAttribute('aria-pressed', 'false');
  await expect(page).toHaveTitle(fiFormat('homeTitle'));
  await expect(page.locator('.brand-wordmark')).toHaveText(brand.nameDevanagari);
  await expect(page.locator('.brand-wordmark')).toHaveAttribute('lang', 'hi');
  await expect(page.getByTestId('brand-link')).toHaveAttribute('aria-label', HI_BRAND_HOME);
  await expect(page.locator('.home-tagline')).toHaveCount(0);
  await expect(page.getByText(brand.tagline)).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(FI.dictionary.homeH1);
  await expect(page.getByTestId('home-trust-line')).toHaveText(FI.dictionary.homeTrustLine);
  await expect(page.getByTestId('home-recheck-notice').locator('.recheck-copy')).toHaveText(
    FI.dictionary.recheckCopy,
  );
  await expect(page.locator('#home-how-heading')).toHaveText(FI.dictionary.homeHowWeCheckHeading);
  await expect(page.locator('.home-how__body')).toHaveText(FI.dictionary.homeHowWeCheckBody);
  await expect(page.getByTestId('home-how-link')).toHaveText(FI.dictionary.homeHowWeCheckLink);
  await expect(page.getByTestId('skip-link')).toHaveText(FI.dictionary.skipToContent);
  const nav = page.locator('nav');
  await expect(nav).toHaveAttribute('aria-label', FI.dictionary.navLabel);
  await expect(
    nav.getByRole('link', { name: FI.dictionary.navHome, exact: true }),
  ).toHaveAttribute('href', '/');
  await expect(
    nav.getByRole('link', { name: FI.dictionary.navAbout, exact: true }),
  ).toHaveAttribute('href', '/about');
  await expect(page.getByTestId('trust-line')).toHaveText(FI.dictionary.footerTrustLine);
  await expect(
    page
      .locator('footer')
      .getByRole('link', { name: FI.dictionary.footerReportCorrection, exact: true }),
  ).toHaveAttribute('href', '/about#corrections');
  await expect(page.getByTestId('language-status')).toHaveText(FI.dictionary.languageStatus);
  await expect(page.locator('.home-kicker, .info-note')).toHaveCount(0);

  const state = await page.evaluate(() => {
    const w = window as unknown as { __sameDocument?: string; __audioStops?: number };
    return {
      marker: w.__sameDocument,
      stops: w.__audioStops,
      lang: localStorage.getItem('samjho:lang'),
      keys: Object.keys(localStorage).sort(),
      sessionKeys: Object.keys(sessionStorage),
      cookies: document.cookie,
    };
  });
  expect(state.marker).toBe('kept');
  expect(state.stops).toBe(1);
  expect(state.lang).toBe('hi-IN');
  expect(state.keys).toEqual(['samjho:lang']);
  expect(state.sessionKeys).toEqual([]);
  expect(state.cookies).toBe('');

  const activeStyle = await hindi.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      background: style.backgroundColor,
      color: style.color,
      weight: Number(style.fontWeight),
      decoration: style.textDecorationLine,
    };
  });
  expect(activeStyle.background).toBe('rgb(255, 224, 102)');
  expect(activeStyle.color).toBe('rgb(22, 35, 59)');
  expect(activeStyle.weight).toBeGreaterThanOrEqual(600);
  expect(activeStyle.decoration).toContain('underline');

  await english.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(english).toBeFocused();
  await expect(english).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveTitle(enFormat('homeTitle'));
  await expect(page.locator('.brand-wordmark')).toHaveText(brand.name);
  await expect(page.getByTestId('brand-link')).toHaveAttribute('aria-label', EN_BRAND_HOME);
  await expect(page.locator('.home-tagline')).toHaveText(brand.tagline);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.homeH1);
  await expect(page.getByTestId('language-status')).toHaveText(en.languageStatus);
  const back = await page.evaluate(() => {
    const w = window as unknown as { __sameDocument?: string; __audioStops?: number };
    return {
      marker: w.__sameDocument,
      stops: w.__audioStops,
      lang: localStorage.getItem('samjho:lang'),
      keys: Object.keys(localStorage).sort(),
    };
  });
  expect(back.marker).toBe('kept');
  expect(back.stops).toBe(2);
  expect(back.lang).toBe('en-IN');
  expect(back.keys).toEqual(['samjho:lang']);
});

test('reviewed Hindi bundle swaps Home feature entries in place without navigating', async ({
  page,
}) => {
  await installHomeState(page, ['checklist', 'cheque', 'schemes']);
  await installHiBundle(page, FI);
  await page.goto('/');
  await expect(page.getByTestId('home-entry')).toHaveCount(3);
  await expect(page.locator('.home-feature__title').nth(0)).toHaveText(en.checklistHeading);
  await expect(page.locator('.home-feature__summary').nth(0)).toHaveText(
    en.homeChecklistOneLiner,
  );
  await page.evaluate(() => {
    const w = window as unknown as { __sameDocument?: string; __startPath?: string };
    w.__sameDocument = 'kept';
    w.__startPath = window.location.pathname;
  });

  await page.getByRole('button', { name: HI_LANGUAGE }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(FI.dictionary.homeH1);
  await expect(page.locator('.home-tagline')).toHaveCount(0);
  await expect(page.getByTestId('home-trust-line')).toHaveText(FI.dictionary.homeTrustLine);
  await expect(page.getByTestId('home-entry')).toHaveCount(3);

  const expectedHi = [
    ['checklist', '01', FI.dictionary.checklistHeading, FI.dictionary.homeChecklistOneLiner, FI.dictionary.homeChecklistWhatYouGet],
    ['cheque', '02', FI.dictionary.chequeHeading, FI.dictionary.homeChequeOneLiner, FI.dictionary.homeChequeWhatYouGet],
    ['schemes', '03', FI.dictionary.schemesHeading, FI.dictionary.homeSchemesOneLiner, FI.dictionary.homeSchemesWhatYouGet],
  ];
  for (let index = 0; index < expectedHi.length; index += 1) {
    const [id, numeral, title, summary, get] = expectedHi[index];
    const entry = page.getByTestId('home-entry').nth(index);
    await expect(entry).toHaveAttribute('data-feature', id);
    await expect(entry.locator('.home-feature__num')).toHaveText(numeral);
    await expect(entry.locator('.home-feature__num')).toHaveAttribute('aria-hidden', 'true');
    await expect(entry.locator('h2')).toHaveText(title);
    await expect(entry.locator('.home-feature__summary')).toHaveText(summary);
    await expect(entry.locator('.home-feature__get')).toHaveText(get);
  }
  await expect(page.locator('.home-how__body')).toHaveText(FI.dictionary.homeHowWeCheckBody);
  await expect(page.locator('#home-how-heading')).toHaveText(
    FI.dictionary.homeHowWeCheckHeading,
  );
  await expect(page.getByTestId('home-how-link')).toHaveText(FI.dictionary.homeHowWeCheckLink);
  const state = await page.evaluate(() => {
    const w = window as unknown as { __sameDocument?: string; __startPath?: string };
    return { marker: w.__sameDocument, path: window.location.pathname, start: w.__startPath };
  });
  expect(state.marker).toBe('kept');
  expect(state.path).toBe(state.start);
});

const ROUTES = [
  {
    path: '/',
    enTitle: enFormat('homeTitle'),
    hiTitle: fiFormat('homeTitle'),
    hiHeading: FI.dictionary.homeH1,
    notice: false,
    home: true,
  },
  {
    path: '/checklist',
    enTitle: enFormat('checklistTitle'),
    hiTitle: fiFormat('checklistTitle'),
    hiHeading: FI.dictionary.recheckHeading,
    notice: true,
    home: false,
  },
  {
    path: '/cheque',
    enTitle: enFormat('chequeTitle'),
    hiTitle: fiFormat('chequeTitle'),
    hiHeading: FI.dictionary.recheckHeading,
    notice: true,
    home: false,
  },
  {
    path: '/schemes',
    enTitle: enFormat('schemesTitle'),
    hiTitle: fiFormat('schemesTitle'),
    hiHeading: FI.dictionary.recheckHeading,
    notice: true,
    home: false,
  },
  {
    path: '/about',
    enTitle: enFormat('aboutTitle'),
    hiTitle: fiFormat('aboutTitle'),
    hiHeading: fiFormat('aboutHeading'),
    notice: false,
    home: false,
  },
];

for (const route of ROUTES) {
  test(`${route.path} swaps every localized string and title in place`, async ({ page }) => {
    await installHiBundle(page, FI);
    await page.goto(route.path);
    await expect(page.getByTestId('language-toggle')).toBeVisible();
    await expect(page).toHaveTitle(route.enTitle);

    await page.getByRole('button', { name: HI_LANGUAGE }).click();

    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
    await expect(page).toHaveTitle(route.hiTitle);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(route.hiHeading);
    await expect(page.getByText(brand.tagline)).toHaveCount(0);
    await expect(page.getByTestId('trust-line')).toHaveText(FI.dictionary.footerTrustLine);
    await expect(page.getByTestId('skip-link')).toHaveText(FI.dictionary.skipToContent);
    await expect(page).toHaveTitle(route.hiTitle);

    if (route.notice) {
      const notice = page.getByTestId('recheck-notice');
      await expect(notice.locator('.recheck-copy')).toHaveText(FI.dictionary.recheckCopy);
      await expect(
        notice.getByRole('link', { name: FI.dictionary.navHome, exact: true }),
      ).toHaveAttribute('href', '/');
      expect(await page.locator('main').innerText()).not.toContain(en.checklistHeading);
      expect(await page.locator('main').innerText()).not.toContain(en.chequeHeading);
      expect(await page.locator('main').innerText()).not.toContain(en.schemesHeading);
    }

    if (route.home) {
      await expect(page.locator('.home-tagline')).toHaveCount(0);
      await expect(page.getByTestId('home-recheck-notice').locator('.recheck-copy')).toHaveText(
        FI.dictionary.recheckCopy,
      );
      await expect(page.locator('.home-how__body')).toHaveText(
        FI.dictionary.homeHowWeCheckBody,
      );
      await expect(page.getByTestId('home-how-link')).toHaveText(
        FI.dictionary.homeHowWeCheckLink,
      );
    }

    if (route.path === '/about') {
      await expect(page.locator('#corrections')).toHaveCount(1);
      await expect(page.locator('#corrections-heading')).toHaveText(
        FI.dictionary.aboutCorrectionsHeading,
      );
      await expect(page.locator('#corrections .section-body')).toHaveText(
        FI.dictionary.aboutCorrectionsBody,
      );
    }
  });
}

test('persisted samjho:lang reloads in the stored reviewed language', async ({ page }) => {
  await installHiBundle(page, FI);
  await page.goto('/');
  await expect(page.getByTestId('language-toggle')).toBeVisible();
  await page.getByRole('button', { name: HI_LANGUAGE }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');

  await page.reload();

  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  await expect(page.getByTestId('language-toggle')).toBeVisible();
  await expect(page.getByRole('button', { name: HI_LANGUAGE })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('.brand-wordmark')).toHaveText(brand.nameDevanagari);
  await expect(page.getByTestId('brand-link')).toHaveAttribute('aria-label', HI_BRAND_HOME);
  await expect(page.locator('.home-tagline')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(FI.dictionary.homeH1);
  await expect(page).toHaveTitle(fiFormat('homeTitle'));
  expect(await page.evaluate(() => Object.keys(localStorage).sort())).toEqual(['samjho:lang']);
});

test('language swap keeps scroll position and does not navigate or reload', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 480 });
  await installHiBundle(page, FI);
  await page.goto('/about');
  await expect(page.getByTestId('language-toggle')).toBeVisible();

  await page.evaluate(() => {
    const w = window as unknown as {
      __sameDocument?: string;
      __startPath?: string;
      __startHref?: string;
      __mainNode?: Element;
      __correctionsNode?: Element;
    };
    w.__sameDocument = 'kept';
    w.__startPath = window.location.pathname;
    w.__startHref = window.location.href;
    w.__mainNode = document.querySelector('main') ?? undefined;
    w.__correctionsNode = document.querySelector('#corrections') ?? undefined;
    document.body.style.minHeight = '2000px';
    window.scrollTo(0, 500);
  });
  const before = await page.evaluate(() => window.scrollY);
  expect(before).toBeGreaterThan(0);

  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const hindi = buttons.find((button) => button.getAttribute('lang') === 'hi');
    (hindi as HTMLButtonElement).click();
  });

  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  await expect(page.locator('.brand-wordmark')).toHaveText(brand.nameDevanagari);
  const after = await page.evaluate(() => {
    const w = window as unknown as {
      __sameDocument?: string;
      __startPath?: string;
      __startHref?: string;
      __mainNode?: Element;
      __correctionsNode?: Element;
    };
    return {
      scrollY: window.scrollY,
      marker: w.__sameDocument,
      path: window.location.pathname,
      startPath: w.__startPath,
      href: window.location.href,
      startHref: w.__startHref,
      navEntries: performance.getEntriesByType('navigation').length,
      mainSame: w.__mainNode === document.querySelector('main'),
      correctionsSame: w.__correctionsNode === document.querySelector('#corrections'),
    };
  });
  expect(after.scrollY).toBe(before);
  expect(after.marker).toBe('kept');
  expect(after.path).toBe(after.startPath);
  expect(after.href).toContain('/about');
  expect(after.href).toBe(after.startHref);
  expect(after.navEntries).toBe(1);
  expect(after.mainSame).toBe(true);
  expect(after.correctionsSame).toBe(true);
});

test('language toggle still swaps in place when localStorage is blocked', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('blocked', 'SecurityError');
      },
    });
  });
  await installHiBundle(page, FI);
  await page.goto('/');
  await expect(page.getByTestId('language-toggle')).toBeVisible();
  await page.getByRole('button', { name: HI_LANGUAGE }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  await expect(page.locator('.brand-wordmark')).toHaveText(brand.nameDevanagari);
  await expect(page.getByTestId('brand-link')).toHaveAttribute('aria-label', HI_BRAND_HOME);
  await expect(page.locator('.home-tagline')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(FI.dictionary.homeH1);
});

test.describe('320px reflow with toggle available', () => {
  test.use({ viewport: { width: 320, height: 568 } });

  test('header wraps without horizontal overflow and keeps 44px targets', async ({ page }) => {
    await installHiBundle(page, FI);
    await page.goto('/');
    await expect(page.getByTestId('language-toggle')).toBeVisible();

    const overflow = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
      inner: window.innerWidth,
    }));
    expect(overflow.doc).toBeLessThanOrEqual(overflow.inner);
    expect(overflow.body).toBeLessThanOrEqual(overflow.inner);

    const brandBox = await page.getByTestId('brand-link').boundingBox();
    const navBox = await page.locator('nav').boundingBox();
    expect(brandBox).not.toBeNull();
    expect(navBox).not.toBeNull();
    expect(navBox!.y).toBeGreaterThanOrEqual(brandBox!.y + brandBox!.height - 1);

    for (const control of await page.locator('nav a, nav button').all()) {
      const box = await control.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.width).toBeGreaterThanOrEqual(44);
    }

    await page.getByRole('button', { name: HI_LANGUAGE }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
    const wordmarkBox = await page.locator('.brand-wordmark').boundingBox();
    expect(wordmarkBox).not.toBeNull();
    expect(wordmarkBox!.width).toBeGreaterThanOrEqual(112);

    const hindiOverflow = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
      inner: window.innerWidth,
    }));
    expect(hindiOverflow.doc).toBeLessThanOrEqual(hindiOverflow.inner);
    expect(hindiOverflow.body).toBeLessThanOrEqual(hindiOverflow.inner);
  });
});
