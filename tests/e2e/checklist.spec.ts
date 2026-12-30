import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { selectChecklistRuntime } from '../../src/lib/featureAvailability.ts';

type Json = Record<string, any>;

const root = process.cwd();
const brand = JSON.parse(
  readFileSync(path.join(root, 'src', 'config', 'brand.json'), 'utf8'),
) as { name: string; nameDevanagari: string; tagline: string };
const en = JSON.parse(
  readFileSync(path.join(root, 'src', 'i18n', 'locales', 'en-IN.json'), 'utf8'),
) as Record<string, string>;
const checklistFixture = JSON.parse(
  readFileSync(
    path.join(root, 'tests', 'fixtures', 'content-verified', 'checklist.json'),
    'utf8',
  ),
) as Json;
const sourcesFixture = JSON.parse(
  readFileSync(
    path.join(root, 'tests', 'fixtures', 'content-verified', 'sources.json'),
    'utf8',
  ),
) as { sources: Json[] };
const hiBundle = JSON.parse(
  readFileSync(
    path.join(root, 'tests', 'fixtures', 'hindi-reviewed-bundle.json'),
    'utf8',
  ),
) as { dictionary: Record<string, string> };

const FIXED_NOW = '2026-12-30';
const BOUNDARY = '2027-01-10';
const AFTER_BOUNDARY = '2027-01-11';
const AFTER_EXPIRY = '2027-02-16';

const BANNED_TEXT = /UNVERIFIED|\bTODO\b|\bTBD\b|lorem|placeholder|coming soon/i;

function format(template: string, vars: Record<string, string>): string {
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name: string) =>
    name in vars ? vars[name] : match,
  );
}

const LEAVING_NOTICE = format(en.outboundLeavingNotice, { appName: brand.name });

function selectionAt(now = FIXED_NOW, mutate?: (checklist: Json) => void) {
  const checklist = structuredClone(checklistFixture);
  mutate?.(checklist);
  return selectChecklistRuntime(
    {
      schemaVersion: 1,
      compiledOn: FIXED_NOW,
      sources: sourcesFixture.sources,
      checklist,
    },
    now,
  );
}

async function installState(page: Page, state: Json) {
  await page.addInitScript((value) => {
    (
      window as unknown as { __SAMJHO_TEST_CHECKLIST_STATE__?: unknown }
    ).__SAMJHO_TEST_CHECKLIST_STATE__ = value;
  }, state);
}

async function openChecklist(page: Page, state?: Json) {
  if (state) await installState(page, state);
  const response = await page.goto('/checklist');
  expect(response?.status()).toBe(200);
}

async function openNormal(page: Page) {
  await openChecklist(page, { selection: selectionAt() });
  await expect(page.getByTestId('checklist-page')).toHaveCount(1);
}

test('production /checklist renders only the neutral re-check notice', async ({ page }) => {
  await openChecklist(page);
  const notice = page.getByTestId('recheck-notice');
  await expect(notice).toHaveCount(1);
  await expect(notice).toContainText(en.recheckHeading);
  await expect(notice).toContainText(en.recheckCopy);
  await expect(notice.getByRole('link', { name: en.navHome, exact: true })).toHaveAttribute(
    'href',
    '/',
  );
  await expect(page.getByTestId('checklist-page')).toHaveCount(0);
  await expect(page.locator('main h1')).toHaveText(en.recheckHeading);
  await expect(page.locator('main')).not.toContainText(en.checklistHeading);
});

test('checklist test bridge is ignored outside webdriver', async ({ page }) => {
  await page.addInitScript((value) => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    (
      window as unknown as { __SAMJHO_TEST_CHECKLIST_STATE__?: unknown }
    ).__SAMJHO_TEST_CHECKLIST_STATE__ = value;
  }, { selection: selectionAt() });
  await page.goto('/checklist');
  await expect(page.getByTestId('recheck-notice')).toHaveCount(1);
  await expect(page.getByTestId('checklist-page')).toHaveCount(0);
});

test('normal checklist renders fixed sections, heading outline and text-only chrome', async ({
  page,
}) => {
  await openNormal(page);

  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText(en.checklistHeading);
  await expect(page.locator('.page-lead')).toHaveText(en.checklistLead);

  await expect(page.locator('main h2')).toHaveText([
    en.checklistRealityHeading,
    en.checklistStepsHeading,
    en.checklistBagHeading,
    en.checklistFeesHeading,
    en.checklistRedFlagsHeading,
    en.checklistSourcesHeading,
  ]);

  await expect(page.locator('main button')).toHaveCount(0);
  await expect(page.locator('main [data-testid="language-toggle"]')).toHaveCount(0);
  const bodyText = await page.locator('main').innerText();
  expect(bodyText).not.toMatch(BANNED_TEXT);
  expect(bodyText).not.toMatch(/listen|reset ticks|packed %|share|export/i);
  expect(bodyText).not.toMatch(/\b\d+\s+(?:steps|items|documents|fees|flags|links)\b/i);
});

test('reality check and steps render verified content, phases and numerals', async ({ page }) => {
  await openNormal(page);

  const reality = page.getByTestId('reality-check');
  await expect(reality).toHaveCount(1);
  await expect(reality.locator('h2')).toHaveText(en.checklistRealityHeading);
  await expect(reality.locator('.checklist-reality__body')).toHaveText(
    checklistFixture.realityCheck.text['en-IN'],
  );

  const steps = page.getByTestId('steps-section');
  await expect(steps.locator('h2')).toHaveText(en.checklistStepsHeading);
  await expect(steps.locator('h3')).toHaveText([
    en.checklistPhaseBefore,
    en.checklistPhaseAt,
    en.checklistPhaseAfter,
  ]);
  await expect(steps.locator('ol')).toHaveCount(3);
  await expect(steps.getByTestId('step-item')).toHaveCount(6);
  await expect(steps.getByTestId('phase-before').getByTestId('step-item')).toHaveCount(2);
  await expect(steps.getByTestId('phase-at').getByTestId('step-item')).toHaveCount(2);
  await expect(steps.getByTestId('phase-after').getByTestId('step-item')).toHaveCount(2);
  await expect(steps.locator('input, button')).toHaveCount(0);

  const items = steps.getByTestId('step-item');
  for (let index = 0; index < 6; index += 1) {
    const item = items.nth(index);
    const source = checklistFixture.steps[index];
    await expect(item.locator('h4')).toHaveText(source.title['en-IN']);
    await expect(item.locator('.step-item__text')).toHaveText(source.text['en-IN']);
    await expect(item.locator('.step-item__num')).toHaveText(String(index + 1).padStart(2, '0'));
    await expect(item.locator('.step-item__num')).toHaveAttribute('aria-hidden', 'true');
  }
});

test('Bag Check fieldsets, doc tags, full-label rows and in-memory ticks work', async ({ page }) => {
  await openNormal(page);

  const bag = page.getByTestId('bag-section');
  await expect(bag.locator('h2')).toHaveText(en.checklistBagHeading);
  await expect(bag.locator('.checklist-intro')).toHaveText(en.checklistBagIntro);
  await expect(bag.locator('fieldset')).toHaveCount(3);
  await expect(bag.locator('legend')).toHaveText([
    en.checklistBagGroupMustCarry,
    en.checklistBagGroupCarryIfYouHave,
    en.checklistBagGroupPhotos,
  ]);
  await expect(bag.getByTestId('bag-group-must')).toHaveCount(1);
  await expect(bag.getByTestId('bag-group-ifhave')).toHaveCount(1);
  await expect(bag.getByTestId('bag-group-photos')).toHaveCount(1);

  const labels = bag.locator('label.bag-row');
  await expect(labels).toHaveCount(8);
  await expect(bag.locator('input[type="checkbox"]')).toHaveCount(8);
  await expect(bag.getByTestId('bag-group-must').locator('label.bag-row')).toHaveCount(4);
  await expect(bag.getByTestId('bag-group-ifhave').locator('label.bag-row')).toHaveCount(2);
  await expect(bag.getByTestId('bag-group-photos').locator('label.bag-row')).toHaveCount(2);

  const tagMap: Record<number, [string, string]> = {
    1: ['original', en.checklistDocTagOriginal],
    3: ['self-attested', en.checklistDocTagSelfAttested],
    4: ['photocopy', en.checklistDocTagPhotocopy],
    6: ['photo', en.checklistDocTagPhoto],
    8: ['optional', en.checklistDocTagOptional],
  };
  for (const [order, [tag, labelText]] of Object.entries(tagMap)) {
    const row = bag.getByTestId(`tick-row-bag.fixture-${order}`);
    await expect(row.locator('.bag-row__text')).toHaveText(
      `Fixture document type ${order}`,
    );
    const pill = row.locator('.doc-tag');
    await expect(pill).toHaveAttribute('data-doc-tag', tag);
    await expect(pill).toContainText(labelText);
    await expect(pill.locator('svg')).toHaveAttribute('aria-hidden', 'true');
  }

  const firstRow = bag.getByTestId('tick-row-bag.fixture-1');
  const optionalRow = bag.getByTestId('tick-row-bag.fixture-8');
  const firstBox = firstRow.locator('input');
  const optionalBox = optionalRow.locator('input');

  const sizes = await page.evaluate(() => {
    const row = document.querySelector('[data-testid="tick-row-bag.fixture-1"]')!;
    const optional = document.querySelector('[data-testid="tick-row-bag.fixture-8"]')!;
    const box = row.querySelector('input')!;
    const text = row.querySelector('.bag-row__text')!;
    const rowStyle = getComputedStyle(row);
    const optionalStyle = getComputedStyle(optional);
    const boxRect = box.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    const optionalRect = optional.getBoundingClientRect();
    return {
      rowHeight: rowRect.height,
      optionalHeight: optionalRect.height,
      boxWidth: boxRect.width,
      boxHeight: boxRect.height,
      borderTopWidth: rowStyle.borderTopWidth,
      mustWeight: Number(rowStyle.fontWeight),
      optionalWeight: Number(optionalStyle.fontWeight),
      optionalFontSize: parseFloat(optionalStyle.fontSize),
      optionalColor: optionalStyle.color,
      textDecoration: getComputedStyle(text).textDecorationLine,
    };
  });
  expect(sizes.rowHeight).toBeGreaterThanOrEqual(56);
  expect(sizes.optionalHeight).toBeGreaterThanOrEqual(56);
  expect(sizes.boxWidth).toBeCloseTo(24, 0);
  expect(sizes.boxHeight).toBeCloseTo(24, 0);
  expect(sizes.borderTopWidth).toBe('2px');
  expect(sizes.mustWeight).toBeGreaterThanOrEqual(600);
  expect(sizes.optionalWeight).toBe(400);
  expect(sizes.optionalFontSize).toBeGreaterThanOrEqual(14);
  expect(sizes.optionalColor).toBe('rgb(22, 35, 59)');
  expect(sizes.textDecoration).toBe('none');

  // Click the whole label to tick, then untick.
  await firstRow.click();
  await expect(firstBox).toBeChecked();
  await expect(firstRow).toHaveAttribute('data-checked', 'true');
  const tickOpacity = await firstRow
    .locator('.bag-row__tick')
    .evaluate((el) => getComputedStyle(el).opacity);
  expect(tickOpacity).toBe('1');
  await expect(firstRow.locator('.bag-row__text')).not.toHaveCSS('text-decoration-line', 'line-through');

  await firstRow.click();
  await expect(firstBox).not.toBeChecked();

  // Keyboard toggling works on the native checkbox.
  await firstBox.focus();
  await page.keyboard.press('Space');
  await expect(firstBox).toBeChecked();
  await expect(optionalBox).not.toBeChecked();

  // T-011 keeps ticks in memory only; no tick persistence key exists yet.
  const storedTicks = await page.evaluate(() =>
    window.localStorage.getItem('samjho:checklist-ticks'),
  );
  expect(storedTicks).toBeNull();
});

test('Official fees table uses headers, kind markers, verified dates and outbound source links', async ({
  page,
}) => {
  await openNormal(page);

  const fees = page.getByTestId('fees-section');
  await expect(fees.locator('h2')).toHaveText(en.checklistFeesHeading);
  await expect(fees.locator('.checklist-intro')).toHaveText(en.checklistFeesIntro);

  const table = fees.locator('table');
  await expect(table).toHaveCount(1);
  await expect(table.locator('caption')).toHaveText(en.checklistFeesCaption);
  await expect(table.locator('thead th')).toHaveText([
    en.checklistFeeColFee,
    en.checklistFeeColKnow,
    en.checklistFeeColSource,
    en.checklistFeeColChecked,
  ]);
  const headerScopes = await table.locator('thead th').evaluateAll((nodes) =>
    nodes.map((node) => node.getAttribute('scope')),
  );
  expect(headerScopes).toEqual(['col', 'col', 'col', 'col']);

  const rows = fees.getByTestId('fee-row');
  await expect(rows).toHaveCount(2);

  const first = rows.nth(0);
  await expect(first.locator('.fees-table__amount')).toHaveText(
    checklistFixture.fees[0].amount['en-IN'],
  );
  await expect(first.locator('.fees-table__kind')).toHaveText(en.checklistFeeKindFree);
  await expect(first.locator('.fees-table__text')).toHaveText(
    checklistFixture.fees[0].text['en-IN'],
  );
  await expect(first.locator('time')).toHaveAttribute('datetime', '2026-12-28');
  await expect(first.locator('time')).toHaveText('28 Dec 2026');

  const second = rows.nth(1);
  await expect(second.locator('.fees-table__kind')).toHaveText(
    en.checklistFeeKindOfficialFee,
  );

  const amountStyle = await first.locator('.fees-table__amount').evaluate((el) => {
    const style = getComputedStyle(el);
    return { fontSize: style.fontSize, variant: style.fontVariantNumeric };
  });
  expect(parseFloat(amountStyle.fontSize)).toBeGreaterThanOrEqual(24);
  expect(amountStyle.variant).toContain('tabular-nums');

  const link = first.getByTestId('fee-source-fee.fixture-1');
  await expect(link).toHaveAttribute(
    'href',
    'https://www.rbi.org.in/fixture-test-page',
  );
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(link).toContainText('www.rbi.org.in');
  await expect(link).toContainText(en.outboundNote);
  await expect(link.locator('svg')).toHaveAttribute('aria-hidden', 'true');

  // Desktop: table headers visible, per-cell labels hidden.
  await expect(table.locator('thead')).toBeVisible();
  await expect(first.locator('.fee-cell__label').first()).toBeHidden();
});

test('red flags are a plain list with danger rule and one leaving notice for complaint links', async ({
  page,
}) => {
  await openNormal(page);

  const section = page.getByTestId('red-flags-section');
  await expect(section.locator('h2')).toHaveText(en.checklistRedFlagsHeading);
  const list = section.getByTestId('redflags-list');
  await expect(list).toHaveCount(1);
  await expect(list.locator('li')).toHaveCount(3);
  await expect(list.locator('li')).toHaveText(
    checklistFixture.redFlags.map((flag: Json) => flag.text['en-IN']),
  );
  await expect(list.locator('svg, img')).toHaveCount(0);
  await expect(list).toHaveCSS('border-left-width', '3px');

  await expect(section.locator('h3')).toHaveText(en.checklistIfWrongHeading);
  await expect(section.locator('h3')).toHaveCount(1);
  const block = section.getByTestId('complaint-block');
  await expect(block).toHaveCount(1);
  await expect(block.locator('.leaving-notice')).toHaveText(LEAVING_NOTICE);
  await expect(page.locator('.leaving-notice')).toHaveCount(1);

  const links = block.getByTestId('complaint-link');
  await expect(links).toHaveCount(2);
  const expectations = [
    {
      href: 'https://www.rbi.org.in/fixture-test-page',
      domain: 'www.rbi.org.in',
      detail: checklistFixture.complaintLinks[0].text['en-IN'],
    },
    {
      href: 'https://cybercrime.gov.in/fixture-test-page',
      domain: 'cybercrime.gov.in',
      detail: checklistFixture.complaintLinks[1].text['en-IN'],
    },
  ];
  for (let index = 0; index < expectations.length; index += 1) {
    const link = links.nth(index);
    const value = expectations[index];
    await expect(link).toHaveAttribute('href', value.href);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    const text = (await link.textContent()) ?? '';
    expect(text.trim().startsWith(value.domain)).toBe(true);
    await expect(link).toContainText(value.detail);
    await expect(link).toContainText(en.outboundNote);
    await expect(link.locator('svg')).toHaveAttribute('aria-hidden', 'true');
  }
});

test('Sources footer shows checked date, live source count and expandable source list', async ({
  page,
}) => {
  await openNormal(page);

  const footer = page.getByTestId('sources-footer');
  await expect(footer.locator('h2')).toHaveText(en.checklistSourcesHeading);
  const checkedLine = (await footer.locator('.sources-checked').textContent()) ?? '';
  expect(checkedLine.replace(/\s+/g, ' ').trim()).toBe(
    'Checked 27 Dec 2026 from 3 official sources',
  );
  const checkedTime = footer.locator('.sources-checked time');
  await expect(checkedTime).toHaveAttribute('datetime', '2026-12-27');
  await expect(checkedTime).toHaveText('27 Dec 2026');

  const details = footer.locator('details');
  await expect(details).toHaveCount(1);
  await expect(details).not.toHaveAttribute('open', '');
  await expect(details.locator('summary')).toHaveText(en.checklistViewSources);
  await details.locator('summary').click();
  await expect(details).toHaveAttribute('open', '');

  const entries = details.getByTestId('source-entry');
  await expect(entries).toHaveCount(3);
  await expect(entries.locator('.sources-list__title')).toHaveText([
    'Fixture RBI official page (test only)',
    'Fixture cybercrime portal page (test only)',
    'Fixture national portal page (test only)',
  ]);
  await expect(entries.locator('.sources-list__publisher')).toContainText([
    'Reserve Bank of India',
    'Ministry of Home Affairs',
    'Government of India',
  ]);
  await expect(footer).not.toContainText('Fixture national scheme portal page');
  const retainedSources = sourcesFixture.sources.filter(
    (source) => source.id !== 'src-fixture-scheme',
  );
  for (let index = 0; index < 3; index += 1) {
    const entry = entries.nth(index);
    const source = retainedSources[index];
    await expect(entry.locator('time')).toHaveAttribute('datetime', '2026-12-27');
    await expect(entry.locator('time')).toHaveText('27 Dec 2026');
    const link = entry.locator('a');
    await expect(link).toHaveAttribute('href', source.url);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(link).toContainText(new URL(source.url).hostname);
    await expect(link).toContainText(en.outboundNote);
  }
});

test('offline tap on a complaint link shows one inline notice with selectable URL and no navigation', async ({
  page,
}) => {
  await openNormal(page);

  await page.evaluate(() => {
    document.documentElement.setAttribute('data-online', 'false');
  });
  const block = page.getByTestId('complaint-block');
  const link = block.getByTestId('complaint-link').first();
  const url = 'https://www.rbi.org.in/fixture-test-page';

  await link.click();
  await expect(page).toHaveURL(/\/checklist$/);
  const notices = block.locator('[role="status"]');
  await expect(notices).toHaveCount(1);
  await expect(notices.locator('.outbound-offline__text')).toHaveText(
    en.outboundOfflineNotice,
  );
  await expect(notices.locator('.outbound-offline__url')).toHaveText(url);
  const urlStyle = await notices.locator('.outbound-offline__url').evaluate((el) => ({
    family: getComputedStyle(el).fontFamily,
    select: getComputedStyle(el).userSelect,
  }));
  expect(urlStyle.family.toLowerCase()).toContain('mono');
  expect(urlStyle.select).toBe('text');

  await link.click();
  await expect(block.locator('[role="status"]')).toHaveCount(1);
  await expect(page).toHaveURL(/\/checklist$/);
});

test('offline detection also honors navigator.onLine false', async ({ page }) => {
  await page.addInitScript((value) => {
    Object.defineProperty(navigator, 'onLine', { get: () => false, configurable: true });
    (
      window as unknown as { __SAMJHO_TEST_CHECKLIST_STATE__?: unknown }
    ).__SAMJHO_TEST_CHECKLIST_STATE__ = value;
  }, { selection: selectionAt() });
  await page.goto('/checklist');
  await expect(page.getByTestId('checklist-page')).toHaveCount(1);

  const link = page.getByTestId('fee-source-fee.fixture-1');
  await link.click();
  await expect(page).toHaveURL(/\/checklist$/);
  const row = page.getByTestId('fee-row').first();
  const notice = row.locator('[role="status"]');
  await expect(notice).toHaveCount(1);
  await expect(notice).toContainText(en.outboundOfflineNotice);
  await expect(notice.locator('.outbound-offline__url')).toHaveText(
    'https://www.rbi.org.in/fixture-test-page',
  );
});

test('runtime stale items are removed while floors still pass and sources recompute', async ({
  page,
}) => {
  const selection = selectionAt(AFTER_BOUNDARY, (checklist) => {
    checklist.realityCheck.recheckBy = BOUNDARY;
    checklist.complaintLinks[1].recheckBy = BOUNDARY;
  });
  expect(selection.available).toBe(true);
  await openChecklist(page, { selection });
  await expect(page.getByTestId('checklist-page')).toHaveCount(1);

  await expect(page.getByTestId('reality-check')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText(
    checklistFixture.realityCheck.text['en-IN'],
  );
  await expect(page.getByTestId('step-item')).toHaveCount(6);
  await expect(page.getByTestId('step-item').last().locator('.step-item__num')).toHaveText(
    '06',
  );

  const links = page.getByTestId('complaint-link');
  await expect(links).toHaveCount(1);
  await expect(links.first()).toContainText('www.rbi.org.in');
  await expect(page.locator('main')).not.toContainText(
    checklistFixture.complaintLinks[1].text['en-IN'],
  );

  const line = (await page.locator('.sources-checked').textContent()) ?? '';
  expect(line.replace(/\s+/g, ' ').trim()).toBe(
    'Checked 27 Dec 2026 from 2 official sources',
  );
  await page.locator('details summary').click();
  await expect(page.getByTestId('source-entry')).toHaveCount(2);
  await expect(page.getByTestId('sources-footer')).not.toContainText(
    'Fixture national portal page',
  );
  const bodyText = await page.locator('main').innerText();
  expect(bodyText).not.toMatch(BANNED_TEXT);
});

test('all-expired selection falls below the runtime floor and shows the re-check notice', async ({
  page,
}) => {
  const selection = selectionAt(AFTER_EXPIRY);
  expect(selection.available).toBe(false);
  await openChecklist(page, { selection });
  await expect(page.getByTestId('recheck-notice')).toHaveCount(1);
  await expect(page.getByTestId('checklist-page')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText(
    checklistFixture.steps[0].text['en-IN'],
  );
  await expect(page.locator('main')).not.toContainText('fixture-test-page');
});

test('render guard drops an unverified record and hides a route that falls below floors', async ({
  page,
}) => {
  const selection = selectionAt();
  const content = selection.content as Json;

  // A non-verified reality check disappears while the rest still renders.
  const withBadReality = structuredClone(content);
  withBadReality.realityCheck.status = 'unverified';
  await openChecklist(page, { content: withBadReality });
  await expect(page.getByTestId('checklist-page')).toHaveCount(1);
  await expect(page.getByTestId('reality-check')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText(
    checklistFixture.realityCheck.text['en-IN'],
  );
  await expect(page.getByTestId('step-item')).toHaveCount(6);

  // A non-verified red flag drops the route below its floor: neutral notice only.
  const withBadFlag = structuredClone(content);
  withBadFlag.redFlags[0].status = 'unverified';
  const fresh = await page.context().newPage();
  await openChecklist(fresh, { content: withBadFlag });
  await expect(fresh.getByTestId('recheck-notice')).toHaveCount(1);
  await expect(fresh.getByTestId('checklist-page')).toHaveCount(0);
  await expect(fresh.locator('main')).not.toContainText(
    checklistFixture.redFlags[0].text['en-IN'],
  );
  await fresh.close();
});

test('at 320px the checklist reflows without horizontal scroll and fee rows stack as labelled blocks', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openNormal(page);

  const overflow = await page.evaluate(() => ({
    scrollWidth: Math.max(
      document.documentElement.scrollWidth,
      document.body.scrollWidth,
    ),
    innerWidth: window.innerWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);

  const firstRow = page.getByTestId('fee-row').first();
  const feeStyles = await firstRow.evaluate((row) => {
    const cells = Array.from(row.querySelectorAll('td'));
    return {
      cells: cells.map((cell) => getComputedStyle(cell).display),
      labels: cells.map((cell) => {
        const label = cell.querySelector('.fee-cell__label');
        return {
          display: label ? getComputedStyle(label).display : null,
          text: label?.textContent ?? null,
        };
      }),
      rowWidth: row.getBoundingClientRect().width,
    };
  });
  expect(feeStyles.cells).toEqual(['block', 'block', 'block', 'block']);
  expect(feeStyles.labels.map((label) => label.display)).toEqual([
    'block',
    'block',
    'block',
    'block',
  ]);
  expect(feeStyles.labels.map((label) => label.text)).toEqual([
    en.checklistFeeColFee,
    en.checklistFeeColKnow,
    en.checklistFeeColSource,
    en.checklistFeeColChecked,
  ]);
  expect(feeStyles.rowWidth).toBeLessThanOrEqual(320);
  await expect(page.locator('.fees-table thead')).toBeHidden();
  await expect(page.locator('.fees-table__amount').first()).toBeVisible();

  const targets = await page.evaluate(() => {
    const height = (selector: string) =>
      document.querySelector(selector)?.getBoundingClientRect().height ?? 0;
    return {
      mustRow: height('[data-testid="tick-row-bag.fixture-1"]'),
      photoRow: height('[data-testid="tick-row-bag.fixture-8"]'),
      summary: height('[data-testid="sources-disclosure"] summary'),
      complaintLink: height('[data-testid="complaint-link"]'),
      sourceLink: height('[data-testid="fee-source-fee.fixture-1"]'),
    };
  });
  expect(targets.mustRow).toBeGreaterThanOrEqual(56);
  expect(targets.photoRow).toBeGreaterThanOrEqual(56);
  expect(targets.summary).toBeGreaterThanOrEqual(44);
  expect(targets.complaintLink).toBeGreaterThanOrEqual(44);
  expect(targets.sourceLink).toBeGreaterThanOrEqual(44);

  for (const width of [360, 480, 640, 768, 1024]) {
    await page.setViewportSize({ width, height: 640 });
    const result = await page.evaluate(() => ({
      scrollWidth: Math.max(
        document.documentElement.scrollWidth,
        document.body.scrollWidth,
      ),
      innerWidth: window.innerWidth,
    }));
    expect(result.scrollWidth).toBeLessThanOrEqual(result.innerWidth);
  }
});

test('reviewed Hindi fixture switches checklist headings, labels and content', async ({ page }) => {
  await page.addInitScript(
    (value: { selection: Json; bundle: Json }) => {
      const w = window as unknown as {
        __SAMJHO_TEST_CHECKLIST_STATE__?: unknown;
        __SAMJHO_TEST_HI_BUNDLE__?: unknown;
      };
      w.__SAMJHO_TEST_CHECKLIST_STATE__ = { selection: value.selection };
      w.__SAMJHO_TEST_HI_BUNDLE__ = value.bundle;
    },
    { selection: selectionAt(), bundle: hiBundle },
  );
  await page.goto('/checklist');
  await expect(page.getByTestId('checklist-page')).toHaveCount(1);
  await page.getByRole('button', { name: hiBundle.dictionary.languageHindi }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');

  await expect(page.locator('h1')).toHaveText(hiBundle.dictionary.checklistHeading);
  await expect(page.getByTestId('reality-check').locator('h2')).toHaveText(
    hiBundle.dictionary.checklistRealityHeading,
  );
  await expect(page.getByTestId('reality-check').locator('.checklist-reality__body')).toHaveText(
    checklistFixture.realityCheck.text['hi-IN'],
  );
  await expect(page.getByTestId('bag-group-must').locator('legend')).toHaveText(
    hiBundle.dictionary.checklistBagGroupMustCarry,
  );
  await expect(page.getByTestId('fee-row').first().locator('.fees-table__kind')).toHaveText(
    hiBundle.dictionary.checklistFeeKindFree,
  );
  await expect(page.getByTestId('complaint-block').locator('.leaving-notice')).toHaveText(
    format(hiBundle.dictionary.outboundLeavingNotice, { appName: brand.name }),
  );
  await expect(page.getByTestId('sources-footer').locator('summary')).toHaveText(
    hiBundle.dictionary.checklistViewSources,
  );
});
