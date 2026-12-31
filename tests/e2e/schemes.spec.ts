import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  APPROVED_SCHEME_IDS,
  selectSchemesRuntime,
} from '../../src/lib/featureAvailability.ts';

type Json = Record<string, any>;

const root = process.cwd();
const brand = JSON.parse(
  readFileSync(path.join(root, 'src/config/brand.json'), 'utf8'),
) as { name: string };
const en = JSON.parse(
  readFileSync(path.join(root, 'src/i18n/locales/en-IN.json'), 'utf8'),
) as Record<string, string>;
const schemesFixture = JSON.parse(
  readFileSync(path.join(root, 'tests/fixtures/content-verified/schemes.json'), 'utf8'),
) as { schemes: Json[] };
const sourcesFixture = JSON.parse(
  readFileSync(path.join(root, 'tests/fixtures/content-verified/sources.json'), 'utf8'),
) as { sources: Json[] };
const hiBundle = JSON.parse(
  readFileSync(path.join(root, 'tests/fixtures/hindi-reviewed-bundle.json'), 'utf8'),
) as { dictionary: Record<string, string> };

const FIXED_NOW = '2026-12-30';
const BOUNDARY = '2027-02-15';
const AFTER_BOUNDARY = '2027-02-16';
const AFTER_EXPIRY = '2027-02-16';

const BANNED_TEXT = /UNVERIFIED|\bTODO\b|\bTBD\b|lorem|placeholder|coming soon/i;
const COUNT_COPY = /\b\d+\s+(?:schemes|cards)\b/i;
const VERDICT_COPY = /\b(?:you(?:'re| are)? (?:eligible|qualified)|qualifies for|guaranteed)\b/i;
const SCHEME_IDS = [...APPROVED_SCHEME_IDS] as string[];

function format(template: string, vars: Record<string, string>): string {
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name: string) =>
    name in vars ? vars[name] : match,
  );
}

const LEAVING_NOTICE = format(en.outboundLeavingNotice, { appName: brand.name });

function displayDate(iso: string, locale: 'en-IN' | 'hi-IN' = 'en-IN'): string {
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${iso}T00:00:00Z`));
}

function selectionAt(
  now = FIXED_NOW,
  mutate?: (compiled: Json) => void,
  mutateContent?: (selection: ReturnType<typeof selectSchemesRuntime>) => void,
) {
  const compiled: Json = {
    schemaVersion: 1,
    compiledOn: FIXED_NOW,
    sources: structuredClone(sourcesFixture.sources),
    schemes: structuredClone(schemesFixture.schemes),
  };
  mutate?.(compiled);
  const selection = selectSchemesRuntime(compiled, now);
  mutateContent?.(selection);
  return selection;
}

async function installState(page: Page, state: Json) {
  await page.addInitScript((value) => {
    (
      window as unknown as { __SAMJHO_TEST_SCHEME_STATE__?: unknown }
    ).__SAMJHO_TEST_SCHEME_STATE__ = value;
  }, state);
}

async function installHiBundle(page: Page) {
  await page.addInitScript((value) => {
    (
      window as unknown as { __SAMJHO_TEST_HI_BUNDLE__?: unknown }
    ).__SAMJHO_TEST_HI_BUNDLE__ = value;
  }, hiBundle);
}

async function openSchemes(page: Page, state?: Json) {
  if (state) await installState(page, state);
  const response = await page.goto('/schemes');
  expect(response?.status()).toBe(200);
}

async function openNormal(page: Page) {
  await openSchemes(page, { selection: selectionAt() });
  await expect(page.getByTestId('schemes-page')).toHaveCount(1);
}

function fixtureScheme(index: number): Json {
  return schemesFixture.schemes[index];
}

test('production /schemes renders only the neutral re-check notice', async ({ page }) => {
  await openSchemes(page);
  const notice = page.getByTestId('recheck-notice');
  await expect(notice).toHaveCount(1);
  await expect(notice).toContainText(en.recheckHeading);
  await expect(notice).toContainText(en.recheckCopy);
  await expect(notice.getByRole('link', { name: en.navHome, exact: true })).toHaveAttribute(
    'href',
    '/',
  );
  await expect(page.getByTestId('schemes-page')).toHaveCount(0);
  await expect(page.locator('main h1')).toHaveText(en.recheckHeading);
  await expect(page.locator('main')).not.toContainText(en.schemesHeading);
  await expect(page.locator('main')).not.toContainText(en.schemesLead);
});

test('scheme test bridge is ignored outside webdriver', async ({ page }) => {
  await page.addInitScript((value) => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    (
      window as unknown as { __SAMJHO_TEST_SCHEME_STATE__?: unknown }
    ).__SAMJHO_TEST_SCHEME_STATE__ = value;
  }, { selection: selectionAt() });
  await page.goto('/schemes');
  await expect(page.getByTestId('recheck-notice')).toHaveCount(1);
  await expect(page.getByTestId('schemes-page')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText(fixtureScheme(0).name['en-IN']);
});

test('normal schemes page renders head, results heading and five verified cards in order with exact labels', async ({
  page,
}) => {
  const audioRequests: string[] = [];
  page.on('request', (request) => {
    if (/\/audio\/|\.mp3|\.opus/.test(request.url())) audioRequests.push(request.url());
  });
  await openNormal(page);

  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText(en.schemesHeading);
  await expect(page.locator('.page-lead')).toHaveText(en.schemesLead);
  await expect(page.locator('main h2')).toHaveCount(1);
  await expect(page.getByTestId('results-heading')).toHaveText(en.schemesResultsHeading);
  await expect(page.getByTestId('results-heading')).toHaveJSProperty('tagName', 'H2');
  await expect(page.locator('main h3')).toHaveCount(0);
  await expect(page.locator('main fieldset')).toHaveCount(0);
  await expect(page.locator('main input, main select, main textarea, main button')).toHaveCount(0);
  await expect(page.locator('#results-status')).toHaveCount(0);
  await expect(page.getByTestId('sources-footer')).toHaveCount(0);
  await expect(page.locator('main img')).toHaveCount(0);

  const cards = page.locator('main details.scheme-card');
  await expect(cards).toHaveCount(5);
  const testIds = await cards.evaluateAll((elements) =>
    elements.map((element) => element.getAttribute('data-testid')),
  );
  expect(testIds).toEqual(SCHEME_IDS.map((id) => `scheme-card-${id}`));

  for (let index = 0; index < 5; index += 1) {
    const scheme = fixtureScheme(index);
    const card = page.getByTestId(`scheme-card-${scheme.id}`);
    const summary = page.getByTestId(`scheme-summary-${scheme.id}`);
    await expect(card).toHaveJSProperty('tagName', 'DETAILS');
    await expect(card).not.toHaveAttribute('open', '');
    await expect(summary).toHaveJSProperty('tagName', 'SUMMARY');
    await expect(summary.locator('h1, h2, h3, h4, h5, h6, a, button, input')).toHaveCount(0);

    const name = summary.locator('.scheme-card__name');
    await expect(name).toHaveJSProperty('tagName', 'SPAN');
    await expect(name).toHaveText(scheme.name['en-IN']);
    await expect(summary.locator('.scheme-card__label').first()).toHaveText(en.schemeWhoLabel);
    await expect(summary.locator('.scheme-card__text')).toHaveText(scheme.who['en-IN']);

    const catchStrip = page.getByTestId(`scheme-catch-${scheme.id}`);
    await expect(catchStrip).toBeVisible();
    await expect(catchStrip.locator('.scheme-card__catch-label')).toHaveText(
      en.schemeCatchLabel,
    );
    await expect(catchStrip.locator('.scheme-card__catch-text')).toHaveText(
      scheme.catch['en-IN'],
    );
    const catchBackground = await catchStrip.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    expect(catchBackground).toBe('rgb(255, 241, 194)');

    const cardStyle = await card.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        radius: style.borderTopLeftRadius,
        borderWidth: style.borderTopWidth,
        background: style.backgroundColor,
        shadow: style.boxShadow,
      };
    });
    expect(cardStyle.radius).toBe('16px');
    expect(cardStyle.borderWidth).toBe('1px');
    expect(cardStyle.background).toBe('rgb(255, 255, 255)');
    expect(cardStyle.shadow).toBe('none');

    const boxes = await card.evaluate((element) => {
      const summaryElement = element.querySelector('summary')!;
      const cardBox = element.getBoundingClientRect();
      const summaryBox = summaryElement.getBoundingClientRect();
      return {
        summaryHeight: summaryBox.height,
        summaryWidth: summaryBox.width,
        cardWidth: cardBox.width,
      };
    });
    expect(boxes.summaryHeight).toBeGreaterThanOrEqual(56);
    expect(boxes.summaryWidth).toBeGreaterThanOrEqual(boxes.cardWidth - 2);
  }

  const bodyText = await page.locator('main').innerText();
  expect(bodyText).not.toMatch(BANNED_TEXT);
  expect(bodyText).not.toMatch(COUNT_COPY);
  expect(bodyText).not.toMatch(VERDICT_COPY);
  expect(bodyText).not.toMatch(/\blisten\b|save|share|alerts?/i);
  expect(audioRequests).toEqual([]);
});

test('details open with click, Enter and Space; expanded content reveals benefit, link, notice and checked date', async ({
  page,
}) => {
  await openNormal(page);
  const scheme = fixtureScheme(0);
  const card = page.getByTestId(`scheme-card-${scheme.id}`);
  const summary = page.getByTestId(`scheme-summary-${scheme.id}`);

  await expect(page.getByTestId(`scheme-benefit-${scheme.id}`)).toBeHidden();
  await summary.focus();
  await page.keyboard.press('Enter');
  await expect(card).toHaveAttribute('open', '');

  const benefit = page.getByTestId(`scheme-benefit-${scheme.id}`);
  await expect(benefit).toBeVisible();
  await expect(benefit.locator('.scheme-card__label')).toHaveText(en.schemeBenefitLabel);
  await expect(benefit.locator('.scheme-card__benefit-text')).toHaveText(
    scheme.benefit['en-IN'],
  );

  const link = page.getByTestId(`scheme-link-${scheme.id}`);
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('href', scheme.officialUrl);
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(link).toContainText(new URL(scheme.officialUrl).hostname);
  await expect(link).toContainText(en.outboundNote);
  await expect(link.locator('svg')).toHaveCount(1);
  await expect(link.locator('svg')).toHaveAttribute('aria-hidden', 'true');

  await expect(card.locator('.leaving-notice')).toHaveText(LEAVING_NOTICE);

  const checked = page.getByTestId(`scheme-checked-${scheme.id}`);
  const expectedDate = displayDate(scheme.verifiedOn);
  await expect(checked).toContainText(
    format(en.schemeChecked, { date: expectedDate }),
  );
  const time = checked.locator('time');
  await expect(time).toHaveAttribute('datetime', scheme.verifiedOn);
  await expect(time).toHaveText(expectedDate);
  const icon = checked.locator('.scheme-card__checked-icon');
  await expect(icon).toHaveAttribute('aria-hidden', 'true');

  await expect(summary).toBeFocused();
  await page.keyboard.press('Space');
  await expect(card).not.toHaveAttribute('open', '');
  await expect(page.getByTestId(`scheme-benefit-${scheme.id}`)).toBeHidden();

  // Opening via click works and the open state is memory-only (reset on reload).
  await summary.click();
  await expect(card).toHaveAttribute('open', '');
  await expect(card.locator('.scheme-card__chevron')).toHaveAttribute('aria-hidden', 'true');
  await page.reload();
  await expect(page.getByTestId('schemes-page')).toHaveCount(1);
  await expect(page.getByTestId(`scheme-card-${scheme.id}`)).not.toHaveAttribute('open', '');
  expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => key.includes('scheme')))).toEqual([]);
});

test('tab order moves through summaries and into the open card link in DOM order', async ({
  page,
}) => {
  await openNormal(page);
  const firstSummary = page.getByTestId(`scheme-summary-${SCHEME_IDS[0]}`);
  await firstSummary.focus();
  for (let index = 0; index < 5; index += 1) {
    await expect(page.getByTestId(`scheme-summary-${SCHEME_IDS[index]}`)).toBeFocused();
    if (index < 4) await page.keyboard.press('Tab');
  }
  await page.keyboard.press('Tab');
  await expect(page.getByTestId(`scheme-summary-${SCHEME_IDS[0]}`)).not.toBeFocused();

  await firstSummary.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId(`scheme-card-${SCHEME_IDS[0]}`)).toHaveAttribute('open', '');
  await page.keyboard.press('Tab');
  await expect(page.getByTestId(`scheme-link-${SCHEME_IDS[0]}`)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByTestId(`scheme-summary-${SCHEME_IDS[1]}`)).toBeFocused();
});

test('chevron animates over 160ms and is instant under reduced motion', async ({ page }) => {
  await openNormal(page);
  const chevron = page.locator('.scheme-card__chevron').first();
  const normal = await chevron.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      duration: style.transitionDuration,
      property: style.transitionProperty,
    };
  });
  expect(normal.property).toContain('transform');
  expect(normal.duration.split(',')[0].trim()).toBe('0.16s');

  const nameTransition = await page.locator('.scheme-card__name').first().evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      duration: style.transitionDuration,
      property: style.transitionProperty,
    };
  });
  expect(nameTransition.property).toContain('background-size');
  expect(nameTransition.duration.split(',')[0].trim()).toBe('0.16s');

  await page.getByTestId(`scheme-summary-${SCHEME_IDS[0]}`).click();
  const rotated = await chevron.evaluate((element) => getComputedStyle(element).transform);
  expect(rotated).not.toBe('none');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  const reduced = await chevron.evaluate((element) => {
    const style = getComputedStyle(element);
    return style.transitionDuration;
  });
  expect(reduced).toBe('0s');
  const reducedName = await page.locator('.scheme-card__name').first().evaluate((element) => {
    const style = getComputedStyle(element);
    return style.transitionDuration;
  });
  expect(reducedName).toBe('0s');
});

test('offline tap on the official link shows an inline status notice and selectable URL without navigating', async ({
  page,
}) => {
  await openNormal(page);
  const scheme = fixtureScheme(0);
  await page.getByTestId(`scheme-summary-${scheme.id}`).click();
  await page.evaluate(() => {
    document.documentElement.setAttribute('data-online', 'false');
  });
  const card = page.getByTestId(`scheme-card-${scheme.id}`);
  const link = page.getByTestId(`scheme-link-${scheme.id}`);
  await link.click();
  await expect(page).toHaveURL(/\/schemes$/);

  const notices = card.locator('[role="status"]');
  await expect(notices).toHaveCount(1);
  await expect(notices).toHaveAttribute('data-testid', 'link-offline-notice');
  await expect(notices.locator('.outbound-offline__text')).toHaveText(
    en.outboundOfflineNotice,
  );
  await expect(notices.locator('.outbound-offline__url')).toHaveText(scheme.officialUrl);
  const urlStyle = await notices.locator('.outbound-offline__url').evaluate((element) => ({
    family: getComputedStyle(element).fontFamily,
    select: getComputedStyle(element).userSelect,
  }));
  expect(urlStyle.family.toLowerCase()).toContain('mono');
  expect(urlStyle.select).toBe('text');

  await link.click();
  await expect(card.locator('[role="status"]')).toHaveCount(1);
  await expect(page).toHaveURL(/\/schemes$/);
});

function expireFirst(compiled: Json, count: number) {
  for (let index = 0; index < compiled.schemes.length; index += 1) {
    compiled.schemes[index].recheckBy =
      index < count ? BOUNDARY : '2027-03-15';
  }
}

test('runtime expiry removes expired cards while 4 and 3 remain without count copy', async ({
  page,
  browser,
}) => {
  const four = selectionAt(AFTER_BOUNDARY, (compiled) => {
    expireFirst(compiled, 1);
  });
  expect(four.available).toBe(true);
  await openSchemes(page, { selection: four });
  await expect(page.getByTestId('schemes-page')).toHaveCount(1);
  await expect(page.locator('main details.scheme-card')).toHaveCount(4);
  await expect(page.getByTestId(`scheme-card-${SCHEME_IDS[0]}`)).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText(fixtureScheme(0).name['en-IN']);
  for (const id of SCHEME_IDS.slice(1)) {
    await expect(page.getByTestId(`scheme-card-${id}`)).toHaveCount(1);
  }
  const fourText = await page.locator('main').innerText();
  expect(fourText).not.toMatch(COUNT_COPY);
  expect(fourText).not.toMatch(/\b[345]\s+schemes\b/i);

  const context = await browser.newContext();
  const secondPage = await context.newPage();
  const three = selectionAt(AFTER_BOUNDARY, (compiled) => {
    expireFirst(compiled, 2);
  });
  expect(three.available).toBe(true);
  await openSchemes(secondPage, { selection: three });
  await expect(secondPage.locator('main details.scheme-card')).toHaveCount(3);
  await expect(secondPage.getByTestId(`scheme-card-${SCHEME_IDS[0]}`)).toHaveCount(0);
  await expect(secondPage.getByTestId(`scheme-card-${SCHEME_IDS[1]}`)).toHaveCount(0);
  const threeText = await secondPage.locator('main').innerText();
  expect(threeText).not.toMatch(COUNT_COPY);
  await context.close();
});

test('fewer than three remaining cards and all-expired selections show the neutral re-check notice', async ({
  page,
  browser,
}) => {
  const belowFloor = selectionAt(AFTER_BOUNDARY, (compiled) => {
    expireFirst(compiled, 3);
  });
  expect(belowFloor.available).toBe(false);
  await openSchemes(page, { selection: belowFloor });
  await expect(page.getByTestId('recheck-notice')).toHaveCount(1);
  await expect(page.getByTestId('schemes-page')).toHaveCount(0);
  await expect(page.locator('main h1')).toHaveText(en.recheckHeading);
  await expect(page.locator('main')).not.toContainText(fixtureScheme(3).name['en-IN']);

  const context = await browser.newContext();
  const expiredPage = await context.newPage();
  const expired = selectionAt(AFTER_EXPIRY);
  expect(expired.available).toBe(false);
  await openSchemes(expiredPage, { selection: expired });
  await expect(expiredPage.getByTestId('recheck-notice')).toHaveCount(1);
  await expect(expiredPage.getByTestId('schemes-page')).toHaveCount(0);
  await expect(expiredPage.locator('main')).not.toContainText(fixtureScheme(0).name['en-IN']);
  await context.close();
});

test('unverified, unknown and malformed scheme records are dropped before render', async ({
  page,
  browser,
}) => {
  const dropped = selectionAt(FIXED_NOW, (compiled) => {
    compiled.schemes[0].id = 'unknown-scheme';
    compiled.schemes[1].status = 'unverified';
  });
  expect(dropped.available).toBe(true);
  if (!dropped.available) throw new Error('expected available selection');
  expect(dropped.content.schemes.length).toBe(3);
  await openSchemes(page, { selection: dropped });
  await expect(page.locator('main details.scheme-card')).toHaveCount(3);
  const droppedText = await page.locator('main').innerText();
  expect(droppedText).not.toContain(fixtureScheme(0).name['en-IN']);
  expect(droppedText).not.toContain(fixtureScheme(1).name['en-IN']);
  expect(droppedText).not.toMatch(BANNED_TEXT);

  const tampered = structuredClone(selectionAt()) as unknown as Json;
  if (!tampered.available) throw new Error('expected available selection');
  tampered.content.schemes[0].status = 'unverified';
  tampered.content.schemes[1].name['en-IN'] = 'Malformed [Real Name]';
  const context = await browser.newContext();
  const tamperedPage = await context.newPage();
  await openSchemes(tamperedPage, { selection: tampered });
  await expect(tamperedPage.locator('main details.scheme-card')).toHaveCount(3);
  const tamperedText = await tamperedPage.locator('main').innerText();
  expect(tamperedText).not.toContain(fixtureScheme(0).name['en-IN']);
  expect(tamperedText).not.toContain(fixtureScheme(1).name['en-IN']);
  expect(tamperedText).not.toContain('[Real Name]');
  await context.close();
});

test('at 320px long scheme names wrap without truncation or overflow and targets stay large', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const longName =
    'Fixture PM Uchchatar Shiksha Protsahan Very Long Scheme Name Without Any Truncation Allowed Across Narrow Screens';
  const selection = selectionAt(FIXED_NOW, (compiled) => {
    compiled.schemes[0].name['en-IN'] = longName;
  });
  await openSchemes(page, { selection });
  await expect(page.getByTestId('schemes-page')).toHaveCount(1);

  const overflow = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
    inner: window.innerWidth,
  }));
  expect(overflow.doc).toBeLessThanOrEqual(overflow.inner);
  expect(overflow.body).toBeLessThanOrEqual(overflow.inner);

  const name = page.getByTestId(`scheme-summary-${SCHEME_IDS[0]}`).locator('.scheme-card__name');
  await expect(name).toHaveText(longName);
  const nameMetrics = await name.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      whiteSpace: style.whiteSpace,
      textOverflow: style.textOverflow,
      overflowWrap: style.overflowWrap,
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
      height: element.getBoundingClientRect().height,
      lineHeight: parseFloat(style.lineHeight),
    };
  });
  expect(nameMetrics.whiteSpace).not.toBe('nowrap');
  expect(nameMetrics.textOverflow).not.toBe('ellipsis');
  expect(nameMetrics.overflowWrap).toBe('anywhere');
  expect(nameMetrics.scrollWidth).toBeLessThanOrEqual(nameMetrics.clientWidth);
  expect(nameMetrics.height).toBeGreaterThan(nameMetrics.lineHeight * 1.5);

  const summary = page.getByTestId(`scheme-summary-${SCHEME_IDS[0]}`);
  const summaryBox = await summary.boundingBox();
  expect(summaryBox).not.toBeNull();
  expect(summaryBox!.x).toBeGreaterThanOrEqual(0);
  expect(summaryBox!.x + summaryBox!.width).toBeLessThanOrEqual(320);
  expect(summaryBox!.height).toBeGreaterThanOrEqual(56);

  await summary.click();
  const link = page.getByTestId(`scheme-link-${SCHEME_IDS[0]}`);
  await expect(link).toBeVisible();
  const linkBox = await link.boundingBox();
  expect(linkBox).not.toBeNull();
  expect(linkBox!.height).toBeGreaterThanOrEqual(44);
  expect(linkBox!.x).toBeGreaterThanOrEqual(0);
  expect(linkBox!.x + linkBox!.width).toBeLessThanOrEqual(320);

  const openedOverflow = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }));
  expect(openedOverflow.doc).toBeLessThanOrEqual(openedOverflow.inner);

  for (const width of [360, 480, 640, 768, 1024]) {
    await page.setViewportSize({ width, height: 640 });
    const widths = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth,
      inner: window.innerWidth,
    }));
    expect(widths.doc).toBeLessThanOrEqual(widths.inner);
  }
});

test('reviewed Hindi fixture swaps scheme labels and content while keeping details open', async ({
  page,
}) => {
  await installHiBundle(page);
  await openSchemes(page, { selection: selectionAt() });
  await expect(page.getByTestId('schemes-page')).toHaveCount(1);
  await page.evaluate(() => {
    (window as unknown as { __sameDocument?: string }).__sameDocument = 'kept';
  });

  const scheme = fixtureScheme(0);
  const card = page.getByTestId(`scheme-card-${scheme.id}`);
  const summary = page.getByTestId(`scheme-summary-${scheme.id}`);
  await summary.click();
  await expect(card).toHaveAttribute('open', '');

  await page.getByRole('button', { name: hiBundle.dictionary.languageHindi }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  expect(
    await page.evaluate(() => (window as unknown as { __sameDocument?: string }).__sameDocument),
  ).toBe('kept');
  await expect(card).toHaveAttribute('open', '');

  await expect(page.locator('h1')).toHaveText(hiBundle.dictionary.schemesHeading);
  await expect(page.locator('.page-lead')).toHaveText(hiBundle.dictionary.schemesLead);
  await expect(page.getByTestId('results-heading')).toHaveText(
    hiBundle.dictionary.schemesResultsHeading,
  );
  await expect(summary.locator('.scheme-card__name')).toHaveText(scheme.name['hi-IN']);
  await expect(summary.locator('.scheme-card__label').first()).toHaveText(
    hiBundle.dictionary.schemeWhoLabel,
  );
  await expect(summary.locator('.scheme-card__text')).toHaveText(scheme.who['hi-IN']);
  await expect(page.getByTestId(`scheme-catch-${scheme.id}`).locator('.scheme-card__catch-label')).toHaveText(
    hiBundle.dictionary.schemeCatchLabel,
  );
  await expect(page.getByTestId(`scheme-catch-${scheme.id}`).locator('.scheme-card__catch-text')).toHaveText(
    scheme.catch['hi-IN'],
  );
  const benefit = page.getByTestId(`scheme-benefit-${scheme.id}`);
  await expect(benefit.locator('.scheme-card__label')).toHaveText(
    hiBundle.dictionary.schemeBenefitLabel,
  );
  await expect(benefit.locator('.scheme-card__benefit-text')).toHaveText(
    scheme.benefit['hi-IN'],
  );
  const link = page.getByTestId(`scheme-link-${scheme.id}`);
  await expect(link).toContainText(hiBundle.dictionary.outboundNote);
  await expect(card.locator('.leaving-notice')).toHaveText(
    format(hiBundle.dictionary.outboundLeavingNotice, { appName: brand.name }),
  );
  const hiDate = displayDate(scheme.verifiedOn, 'hi-IN');
  const checked = page.getByTestId(`scheme-checked-${scheme.id}`);
  await expect(checked.locator('time')).toHaveText(hiDate);
  await expect(checked).toContainText(
    format(hiBundle.dictionary.schemeChecked, { date: hiDate }),
  );
  expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => key.includes('scheme')))).toEqual([]);

  await page.getByRole('button', { name: hiBundle.dictionary.languageEnglish }).click();
  await expect(page.locator('h1')).toHaveText(en.schemesHeading);
  await expect(card).toHaveAttribute('open', '');
  await expect(summary.locator('.scheme-card__name')).toHaveText(scheme.name['en-IN']);
  await expect(summary.locator('.scheme-card__label').first()).toHaveText(en.schemeWhoLabel);
  await expect(card.locator('.leaving-notice')).toHaveText(LEAVING_NOTICE);
});
