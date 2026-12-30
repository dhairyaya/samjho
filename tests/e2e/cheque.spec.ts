import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  P1_CHEQUE_FIELDS,
  WAIVER_IDS,
  selectChequeRuntime,
} from '../../src/lib/featureAvailability.ts';

type Json = Record<string, any>;

const root = process.cwd();
const en = JSON.parse(
  readFileSync(path.join(root, 'src', 'i18n', 'locales', 'en-IN.json'), 'utf8'),
) as Record<string, string>;
const chequeFixture = JSON.parse(
  readFileSync(
    path.join(root, 'tests', 'fixtures', 'content-verified', 'cheque.json'),
    'utf8',
  ),
) as Json;
const audioFixture = JSON.parse(
  readFileSync(
    path.join(root, 'tests', 'fixtures', 'content-verified', 'audio', 'manifest.json'),
    'utf8',
  ),
) as Json[];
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
const AFTER_BOUNDARY = '2027-01-11';
const BOUNDARY = '2027-01-10';

const ALL_FIELD_IDS = [
  'date',
  'payee',
  'amount-figures',
  'amount-words',
  'crossing',
  'signature',
  'cheque-number',
  'micr-band',
];

const BANNED_TEXT = /UNVERIFIED|\bTODO\b|\bTBD\b|lorem|placeholder|coming soon/i;
const COUNT_COPY = /\b\d+\s+(?:fields|clips|hotspots|steps|items|schemes)\b|\b\d+\s+of\s+\d+\b/i;
const BANK_NAME =
  /\b(?:SBI|State Bank of India|HDFC|ICICI|Axis Bank|Kotak|Punjab National Bank|PNB|Bank of Baroda|Canara Bank|Union Bank|Reserve Bank of India|RBI)\b/i;

function compiledBase(): Json {
  return {
    schemaVersion: 1,
    compiledOn: FIXED_NOW,
    sources: structuredClone(sourcesFixture.sources),
    cheque: structuredClone(chequeFixture),
    audio: structuredClone(audioFixture),
    waivers: [],
  };
}

function selectionAt(now = FIXED_NOW, mutate?: (compiled: Json) => void) {
  const compiled = compiledBase();
  mutate?.(compiled);
  return selectChequeRuntime(compiled, now);
}

function makeP1(compiled: Json) {
  compiled.cheque.fields = compiled.cheque.fields.filter((field: Json) =>
    P1_CHEQUE_FIELDS.includes(field.id),
  );
  const ids = new Set(compiled.cheque.fields.map((field: Json) => field.id));
  compiled.audio = compiled.audio.filter((entry: Json) => ids.has(entry.fieldId));
  compiled.waivers = [
    {
      id: WAIVER_IDS.p1ChequeSixFields,
      recordedBy: 'Fixture Owner (test only)',
      recordedOn: '2026-12-29',
      note: 'Fixture P1 waiver for tests',
    },
  ];
}

async function installState(page: Page, state: Json) {
  await page.addInitScript((value) => {
    (
      window as unknown as { __SAMJHO_TEST_CHEQUE_STATE__?: unknown }
    ).__SAMJHO_TEST_CHEQUE_STATE__ = value;
  }, state);
}

async function installHiBundle(page: Page) {
  await page.addInitScript((value) => {
    (
      window as unknown as { __SAMJHO_TEST_HI_BUNDLE__?: unknown }
    ).__SAMJHO_TEST_HI_BUNDLE__ = value;
  }, hiBundle);
}

async function openCheque(page: Page, state?: Json) {
  if (state) await installState(page, state);
  const response = await page.goto('/cheque');
  expect(response?.status()).toBe(200);
}

async function openNormal(page: Page) {
  await openCheque(page, { selection: selectionAt() });
  await expect(page.getByTestId('cheque-page')).toHaveCount(1);
}

function fixtureField(id: string): Json {
  const field = chequeFixture.fields.find((entry: Json) => entry.id === id);
  if (!field) throw new Error(`missing fixture field ${id}`);
  return field;
}

test('production /cheque renders only the neutral re-check notice', async ({ page }) => {
  const audioRequests: string[] = [];
  page.on('request', (request) => {
    if (/\/audio\/|\.mp3|\.opus/.test(request.url())) audioRequests.push(request.url());
  });
  await openCheque(page);
  const notice = page.getByTestId('recheck-notice');
  await expect(notice).toHaveCount(1);
  await expect(notice).toContainText(en.recheckHeading);
  await expect(notice).toContainText(en.recheckCopy);
  await expect(page.getByTestId('cheque-page')).toHaveCount(0);
  await expect(page.locator('main h1')).toHaveText(en.recheckHeading);
  await expect(page.locator('main')).not.toContainText(en.chequeHeading);
  await expect(page.locator('main')).not.toContainText(en.chequeDisclaimer);
  await expect(page.locator('main .cheque-hotspot')).toHaveCount(0);
  await expect(page.locator('main button')).toHaveCount(0);
  expect(audioRequests).toEqual([]);
});

test('cheque test bridge is ignored outside webdriver', async ({ page }) => {
  await page.addInitScript((value) => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    (
      window as unknown as { __SAMJHO_TEST_CHEQUE_STATE__?: unknown }
    ).__SAMJHO_TEST_CHEQUE_STATE__ = value;
  }, { selection: selectionAt() });
  await page.goto('/cheque');
  await expect(page.getByTestId('recheck-notice')).toHaveCount(1);
  await expect(page.getByTestId('cheque-page')).toHaveCount(0);
});

test('normal cheque page renders SAMPLE label, blank SVG drawing, disclaimer and field list', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  const audioRequests: string[] = [];
  page.on('request', (request) => {
    if (/\/audio\/|\.mp3|\.opus/.test(request.url())) audioRequests.push(request.url());
  });

  await openNormal(page);
  await expect(page.getByTestId('recheck-notice')).toHaveCount(0);

  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText(en.chequeHeading);
  await expect(page.locator('.page-lead')).toHaveText(en.chequeLead);

  // DOM order: SAMPLE label -> drawing SVG -> disclaimer -> list heading -> list -> hidden panel.
  const domOrder = await page.evaluate(() => {
    const nodes = [
      document.querySelector('[data-testid="sample-label"]'),
      document.querySelector('[data-testid="cheque-svg"]'),
      document.querySelector('[data-testid="cheque-disclaimer"]'),
      document.querySelector('#cheque-fields-heading'),
      document.querySelector('.cheque-field-list'),
      document.querySelector('#tip-panel'),
    ];
    if (nodes.some((node) => node === null)) return false;
    return nodes.every(
      (node, index) =>
        index === 0 ||
        ((nodes[index - 1]!.compareDocumentPosition(node!) &
          Node.DOCUMENT_POSITION_FOLLOWING) !==
          0),
    );
  });
  expect(domOrder).toBe(true);

  const sampleLabel = page.getByTestId('sample-label');
  await expect(sampleLabel).toBeVisible();
  await expect(sampleLabel).toHaveText(en.chequeSampleLabel);
  const sampleStyle = await sampleLabel.evaluate((element) => {
    const style = getComputedStyle(element);
    return { background: style.backgroundColor, fontWeight: style.fontWeight };
  });
  expect(sampleStyle.background).toBe('rgb(255, 224, 102)');
  expect(Number(sampleStyle.fontWeight)).toBeGreaterThanOrEqual(600);

  const svg = page.getByTestId('cheque-svg');
  await expect(svg).toHaveAttribute('role', 'img');
  await expect(svg).toHaveAttribute('aria-labelledby', 'cheque-title cheque-desc');
  await expect(svg.locator('title#cheque-title')).toHaveText(en.chequeSvgTitle);
  await expect(svg.locator('desc#cheque-desc')).toHaveText(en.chequeSvgDesc);
  await expect(svg).toHaveAttribute('viewBox', '0 0 640 560');
  await expect(page.getByRole('img', { name: new RegExp(en.chequeSvgTitle) })).toHaveCount(1);

  // Clear visible SAMPLE mark inside the drawing, hidden from assistive tech.
  const sampleMark = svg.locator('.cheque-svg__sample-mark');
  await expect(sampleMark).toHaveCount(1);
  await expect(sampleMark).toHaveText(en.chequeSampleMark);
  await expect(sampleMark).toHaveAttribute('aria-hidden', 'true');
  await expect(sampleMark).toBeVisible();

  // Original line-work only: no links, images, or form controls inside the drawing.
  await expect(svg.locator('a, image, foreignObject, input, button')).toHaveCount(0);
  await expect(page.locator('.cheque-drawing a, .cheque-drawing input, .cheque-drawing button')).toHaveCount(0);
  const svgText = (await svg.locator('text').allTextContents()).join(' ').replace(/\s+/g, ' ').trim();
  expect(svgText).not.toMatch(BANK_NAME);
  expect(svgText).not.toMatch(/account|customer|branch|ifsc|signature\s+of/i);
  for (const match of svgText.matchAll(/\d+/g)) {
    expect(match[0]).toMatch(/^0+$/);
  }
  for (const field of chequeFixture.fields) {
    expect(svgText).toContain(field.name['en-IN'].replace(/\s+/g, ' '));
  }
  // The signature field is drawn blank: label and line only, no signature scribble.
  const signatureGroup = page.getByTestId('cheque-drawn-signature');
  await expect(signatureGroup.locator('line')).toHaveCount(1);
  await expect(signatureGroup.locator('path')).toHaveCount(0);

  const disclaimer = page.getByTestId('cheque-disclaimer');
  await expect(disclaimer).toBeVisible();
  await expect(disclaimer).toHaveText(en.chequeDisclaimer);

  // Hotspots: one per field, pointer/touch overlay only, not buttons, not focusable.
  const hotspots = page.locator('.cheque-hotspot');
  await expect(hotspots).toHaveCount(8);
  for (const id of ALL_FIELD_IDS) {
    const hotspot = page.getByTestId(`hotspot-${id}`);
    await expect(hotspot).toHaveCount(1);
    await expect(hotspot).toHaveAttribute('aria-hidden', 'true');
    const info = await hotspot.evaluate((element) => ({
      tag: element.tagName,
      tabIndex: (element as HTMLElement).tabIndex,
      role: element.getAttribute('role'),
      label: element.getAttribute('aria-label'),
      title: element.getAttribute('title'),
      text: element.textContent,
    }));
    expect(info.tag).not.toBe('BUTTON');
    expect(info.tabIndex).toBe(-1);
    expect(info.role).toBeNull();
    expect(info.label).toBeNull();
    expect(info.title).toBeNull();
    expect(info.text).toBe('');
  }
  // No hotspot is inserted into the tab order.
  const tabbables = await page.evaluate(() =>
    Array.from(document.querySelectorAll('.cheque-hotspot')).map(
      (element) => element.getAttribute('tabindex'),
    ),
  );
  expect(tabbables.every((value) => value === null)).toBe(true);

  // Field list.
  const heading = page.locator('#cheque-fields-heading');
  await expect(heading).toHaveText(en.chequeFieldsHeading);
  await expect(page.locator('main h2')).toHaveText([en.chequeFieldsHeading]);
  await expect(page.locator('.cheque-fields__hint')).toHaveText(en.chequeListHint);

  const fieldButtons = page.locator('.cheque-field-list button');
  await expect(fieldButtons).toHaveCount(8);
  await expect(page.locator('.cheque-field-list li')).toHaveCount(8);
  for (let index = 0; index < ALL_FIELD_IDS.length; index += 1) {
    const id = ALL_FIELD_IDS[index];
    const button = page.locator(`#field-btn-${id}`);
    await expect(button).toHaveCount(1);
    await expect(button).toHaveAttribute('type', 'button');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(button).toHaveAttribute('aria-controls', 'tip-panel');
    const field = fixtureField(id);
    await expect(button).toContainText(field.name['en-IN']);
    const numeral = button.locator('.cheque-field-btn__num');
    await expect(numeral).toHaveText(String(index + 1).padStart(2, '0'));
    await expect(numeral).toHaveAttribute('aria-hidden', 'true');
    const chevron = button.locator('.cheque-field-btn__chevron');
    await expect(chevron).toHaveAttribute('aria-hidden', 'true');
  }
  await expect(page.locator('.cheque-field-btn__selected')).toHaveCount(0);
  await expect(page.locator('#tip-panel')).toHaveCount(1);
  await expect(page.locator('#tip-panel')).toBeHidden();
  await expect(page.locator('main audio')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText('Listen');

  const mainText = await page.locator('main').innerText();
  expect(mainText).not.toMatch(BANNED_TEXT);
  expect(mainText).not.toMatch(COUNT_COPY);
  expect(mainText).not.toMatch(BANK_NAME);

  expect(audioRequests).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test('list buttons select keyboard-operably, mark Selected and rotate the chevron', async ({
  page,
}) => {
  await openNormal(page);
  await page.evaluate(() => {
    const w = window as unknown as { __audioStops?: number };
    w.__audioStops = 0;
    document.addEventListener('samjho-audio-stop', () => {
      w.__audioStops = (w.__audioStops ?? 0) + 1;
    });
  });

  const date = page.locator('#field-btn-date');
  await date.focus();
  await page.keyboard.press('Enter');
  await expect(date).toBeFocused();
  await expect(date).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#field-btn-payee')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#field-btn-date .cheque-field-btn__selected')).toHaveText(en.chequeSelectedLabel);
  await expect(page.locator('.cheque-field-btn__selected')).toHaveCount(1);
  await expect(page.getByTestId('cheque-drawn-date').getByTestId('cheque-selected-highlight')).toHaveCount(1);
  await expect(page.getByTestId('cheque-drawn-date').getByTestId('cheque-selected-outline')).toHaveCount(1);
  await expect(page.getByTestId('cheque-drawn-payee').locator('.cheque-svg__selected-outline')).toHaveCount(0);

  const selectedStyle = await date.evaluate((element) => {
    const style = getComputedStyle(element);
    const chevron = element.querySelector('.cheque-field-btn__chevron') as SVGElement;
    return {
      background: style.backgroundColor,
      chevronTransform: getComputedStyle(chevron).transform,
      labelDecoration: getComputedStyle(element.querySelector('.cheque-field-btn__label')!).textDecorationLine,
    };
  });
  expect(selectedStyle.background).toBe('rgb(255, 224, 102)');
  expect(selectedStyle.chevronTransform).not.toBe('none');
  expect(selectedStyle.labelDecoration).toContain('underline');
  expect(await page.evaluate(() => (window as unknown as { __audioStops?: number }).__audioStops)).toBe(1);

  const payee = page.locator('#field-btn-payee');
  await payee.focus();
  await page.keyboard.press('Space');
  await expect(payee).toBeFocused();
  await expect(payee).toHaveAttribute('aria-expanded', 'true');
  await expect(date).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.cheque-field-btn__selected')).toHaveCount(1);
  await expect(page.locator('#field-btn-payee .cheque-field-btn__selected')).toHaveText(en.chequeSelectedLabel);
  await expect(page.getByTestId('cheque-drawn-date').locator('.cheque-svg__selected-outline')).toHaveCount(0);
  await expect(page.getByTestId('cheque-drawn-payee').locator('.cheque-svg__selected-outline')).toHaveCount(1);
  expect(await page.evaluate(() => (window as unknown as { __audioStops?: number }).__audioStops)).toBe(2);
});

test('hotspots select without moving focus, switch fields and stop audio', async ({
  page,
}) => {
  await openNormal(page);
  await page.evaluate(() => {
    const w = window as unknown as { __audioStops?: number };
    w.__audioStops = 0;
    document.addEventListener('samjho-audio-stop', () => {
      w.__audioStops = (w.__audioStops ?? 0) + 1;
    });
  });

  const focused = page.locator('#field-btn-date');
  await focused.focus();
  await page.getByTestId('hotspot-crossing').click();
  await expect(page.locator('#field-btn-crossing')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#field-btn-crossing .cheque-field-btn__selected')).toHaveText(en.chequeSelectedLabel);
  await expect(focused).toBeFocused();
  await expect(page.getByTestId('cheque-drawn-crossing').getByTestId('cheque-selected-highlight')).toHaveCount(1);
  expect(await page.evaluate(() => (window as unknown as { __audioStops?: number }).__audioStops)).toBe(1);

  await page.getByTestId('hotspot-signature').click();
  await expect(page.locator('#field-btn-signature')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#field-btn-crossing')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.cheque-field-btn__selected')).toHaveCount(1);
  await expect(focused).toBeFocused();
  expect(await page.evaluate(() => (window as unknown as { __audioStops?: number }).__audioStops)).toBe(2);
});

test('hotspot hit areas are at least 44 px, never overlap and sit inside the drawing', async ({
  page,
}) => {
  await openNormal(page);
  const geometry = await page.evaluate(() => {
    const drawing = document.querySelector('[data-testid="cheque-drawing"]')!.getBoundingClientRect();
    const boxes = Array.from(document.querySelectorAll('.cheque-hotspot')).map((element) => {
      const rect = element.getBoundingClientRect();
      return {
        field: element.getAttribute('data-field-id')!,
        x: rect.x,
        y: rect.y,
        w: rect.width,
        h: rect.height,
        bottom: rect.bottom,
        right: rect.right,
      };
    });
    return { drawing, boxes };
  });
  expect(geometry.boxes).toHaveLength(8);
  for (const box of geometry.boxes) {
    expect(box.w).toBeGreaterThanOrEqual(44);
    expect(box.h).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(geometry.drawing.x - 1);
    expect(box.right).toBeLessThanOrEqual(geometry.drawing.x + geometry.drawing.width + 1);
    expect(box.y).toBeGreaterThanOrEqual(geometry.drawing.y - 1);
    expect(box.bottom).toBeLessThanOrEqual(geometry.drawing.y + geometry.drawing.height + 1);
  }
  for (let i = 0; i < geometry.boxes.length; i += 1) {
    for (let j = i + 1; j < geometry.boxes.length; j += 1) {
      const a = geometry.boxes[i];
      const b = geometry.boxes[j];
      const overlaps =
        a.x < b.right && a.right > b.x && a.y < b.bottom && a.bottom > b.y;
      expect(overlaps, `${a.field} overlaps ${b.field}`).toBe(false);
    }
  }
  const words = geometry.boxes.find((box) => box.field === 'amount-words')!;
  const figures = geometry.boxes.find((box) => box.field === 'amount-figures')!;
  expect(words.right).toBeLessThan(figures.x);
  const micr = geometry.boxes.find((box) => box.field === 'micr-band')!;
  for (const box of geometry.boxes) {
    if (box.field === 'micr-band') continue;
    expect(micr.y).toBeGreaterThanOrEqual(box.bottom);
  }
  expect((geometry.drawing.bottom - micr.bottom) / geometry.drawing.height).toBeLessThanOrEqual(
    0.03,
  );
});

test('touch hotspot taps select the field and keep focus where it was', async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 360, height: 740 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await installState(page, { selection: selectionAt() });
  const response = await page.goto('/cheque');
  expect(response?.status()).toBe(200);
  await expect(page.getByTestId('cheque-page')).toHaveCount(1);

  const focused = page.locator('#field-btn-date');
  await focused.focus();
  const hotspot = page.getByTestId('hotspot-payee');
  await hotspot.scrollIntoViewIfNeeded();
  const box = await hotspot.boundingBox();
  expect(box).not.toBeNull();
  await page.touchscreen.tap(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await expect(page.locator('#field-btn-payee')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#field-btn-payee .cheque-field-btn__selected')).toHaveText(en.chequeSelectedLabel);
  await expect(focused).toBeFocused();
  await context.close();
});

test('P1 six-field fixture renders six hotspots and re-packed list numerals with no count copy', async ({
  page,
}) => {
  await openCheque(page, { selection: selectionAt(FIXED_NOW, makeP1) });
  await expect(page.getByTestId('cheque-page')).toHaveCount(1);
  await expect(page.getByTestId('recheck-notice')).toHaveCount(0);

  const p1Ids = ['date', 'payee', 'amount-figures', 'amount-words', 'crossing', 'signature'];
  const buttons = page.locator('.cheque-field-list button');
  await expect(buttons).toHaveCount(6);
  await expect(page.locator('.cheque-field-list li')).toHaveCount(6);
  for (let index = 0; index < p1Ids.length; index += 1) {
    const id = p1Ids[index];
    const button = page.locator(`#field-btn-${id}`);
    await expect(button).toContainText(fixtureField(id).name['en-IN']);
    await expect(button.locator('.cheque-field-btn__num')).toHaveText(
      String(index + 1).padStart(2, '0'),
    );
  }
  for (const removed of ['cheque-number', 'micr-band']) {
    await expect(page.locator(`#field-btn-${removed}`)).toHaveCount(0);
    await expect(page.getByTestId(`hotspot-${removed}`)).toHaveCount(0);
    await expect(page.getByTestId(`cheque-drawn-${removed}`)).toHaveCount(0);
  }
  await expect(page.locator('.cheque-hotspot')).toHaveCount(6);
  await expect(page.getByTestId('cheque-svg')).toHaveAttribute('viewBox', '0 0 640 448');
  const svgText = (await page.getByTestId('cheque-svg').locator('text').allTextContents())
    .join(' ')
    .replace(/\s+/g, ' ');
  expect(svgText).not.toContain('Cheque number');
  expect(svgText).not.toContain('MICR');
  expect(svgText).toContain(fixtureField('signature').name['en-IN']);
  await expect(page.getByTestId('sample-label')).toBeVisible();

  await page.getByTestId('hotspot-amount-figures').click();
  await expect(page.locator('#field-btn-amount-figures')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.cheque-field-btn__selected')).toHaveCount(1);

  const mainText = await page.locator('main').innerText();
  expect(mainText).not.toMatch(COUNT_COPY);
  expect(mainText).not.toContain('6 fields');
  expect(mainText).not.toMatch(BANNED_TEXT);
});

test('expired fields leave hotspots, drawing and list; list numerals re-pack', async ({
  page,
}) => {
  const selection = selectionAt(AFTER_BOUNDARY, (compiled) => {
    compiled.cheque.fields.find((field: Json) => field.id === 'date').recheckBy = BOUNDARY;
  });
  expect(selection.available).toBe(true);
  expect((selection.content as Json).fields).toHaveLength(7);

  await openCheque(page, { selection });
  await expect(page.getByTestId('cheque-page')).toHaveCount(1);

  const expected = [
    'payee',
    'amount-figures',
    'amount-words',
    'crossing',
    'signature',
    'cheque-number',
    'micr-band',
  ];
  const buttons = page.locator('.cheque-field-list button');
  await expect(buttons).toHaveCount(7);
  for (let index = 0; index < expected.length; index += 1) {
    const id = expected[index];
    const button = page.locator(`#field-btn-${id}`);
    await expect(button.locator('.cheque-field-btn__num')).toHaveText(
      String(index + 1).padStart(2, '0'),
    );
  }
  await expect(page.locator('#field-btn-date')).toHaveCount(0);
  await expect(page.getByTestId('hotspot-date')).toHaveCount(0);
  await expect(page.getByTestId('cheque-drawn-date')).toHaveCount(0);
  await expect(page.locator('.cheque-hotspot')).toHaveCount(7);
  const svgText = (await page.getByTestId('cheque-svg').locator('text').allTextContents())
    .join(' ')
    .replace(/\s+/g, ' ');
  expect(svgText).not.toContain(fixtureField('date').name['en-IN']);

  await page.getByTestId('hotspot-payee').click();
  await expect(page.locator('#field-btn-payee')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#field-btn-payee .cheque-field-btn__selected')).toHaveText(en.chequeSelectedLabel);
});

test('below-floor selections and malformed injected content render the neutral notice', async ({
  page,
}) => {
  const belowFloor = selectionAt(FIXED_NOW, (compiled) => {
    compiled.cheque.fields = compiled.cheque.fields.slice(0, 5);
    const ids = new Set(compiled.cheque.fields.map((field: Json) => field.id));
    compiled.audio = compiled.audio.filter((entry: Json) => ids.has(entry.fieldId));
  });
  expect(belowFloor.available).toBe(false);
  await openCheque(page, { selection: belowFloor });
  await expect(page.getByTestId('recheck-notice')).toHaveCount(1);
  await expect(page.getByTestId('cheque-page')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText(en.chequeFieldsHeading);
  await expect(page.locator('main')).not.toContainText(BANNED_TEXT);
});

test('injected content with fewer than six valid fields renders the neutral notice', async ({
  page,
}) => {
  const content = structuredClone(
    selectionAt().content as unknown as Json,
  );
  content.fields = content.fields.slice(0, 5);
  await openCheque(page, { content });
  await expect(page.getByTestId('recheck-notice')).toHaveCount(1);
  await expect(page.getByTestId('cheque-page')).toHaveCount(0);
  await expect(page.locator('main .cheque-hotspot')).toHaveCount(0);
  await expect(page.locator('main button')).toHaveCount(0);
});

test('field records that are not verified never render', async ({ page }) => {
  const content = structuredClone(
    selectionAt().content as unknown as Json,
  );
  content.fields.find((field: Json) => field.id === 'date').status = 'unverified';
  await openCheque(page, { content });
  await expect(page.getByTestId('cheque-page')).toHaveCount(1);
  await expect(page.locator('.cheque-field-list button')).toHaveCount(7);
  await expect(page.locator('#field-btn-date')).toHaveCount(0);
  await expect(page.getByTestId('hotspot-date')).toHaveCount(0);
  await expect(page.getByTestId('cheque-drawn-date')).toHaveCount(0);
  await expect(page.locator('.cheque-field-list')).not.toContainText(
    fixtureField('date').name['en-IN'],
  );
  await expect(page.locator('main')).not.toContainText(/unverified/i);
});

test('several records that are not verified hide the whole page below the floor', async ({
  page,
}) => {
  const content = structuredClone(
    selectionAt().content as unknown as Json,
  );
  for (const id of ['date', 'payee', 'amount-figures']) {
    content.fields.find((field: Json) => field.id === id).status = 'unverified';
  }
  await openCheque(page, { content });
  await expect(page.getByTestId('recheck-notice')).toHaveCount(1);
  await expect(page.getByTestId('cheque-page')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText(BANNED_TEXT);
});

test('language swap updates cheque copy and drawing labels while keeping the selected field', async ({
  page,
}) => {
  await installHiBundle(page);
  await openNormal(page);
  await page.evaluate(() => {
    (window as unknown as { __sameDocument?: string }).__sameDocument = 'kept';
  });

  await page.locator('#field-btn-date').click();
  await expect(page.locator('#field-btn-date')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#field-btn-date .cheque-field-btn__selected')).toHaveText(en.chequeSelectedLabel);

  await page.getByRole('button', { name: hiBundle.dictionary.languageHindi }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  expect(await page.evaluate(() => (window as unknown as { __sameDocument?: string }).__sameDocument)).toBe('kept');

  await expect(page.locator('h1')).toHaveText(hiBundle.dictionary.chequeHeading);
  await expect(page.locator('.page-lead')).toHaveText(hiBundle.dictionary.chequeLead);
  await expect(page.getByTestId('sample-label')).toHaveText(
    hiBundle.dictionary.chequeSampleLabel,
  );
  await expect(page.getByTestId('cheque-disclaimer')).toHaveText(
    hiBundle.dictionary.chequeDisclaimer,
  );
  await expect(page.locator('#cheque-fields-heading')).toHaveText(
    hiBundle.dictionary.chequeFieldsHeading,
  );
  await expect(page.locator('.cheque-fields__hint')).toHaveText(
    hiBundle.dictionary.chequeListHint,
  );
  await expect(page.getByTestId('cheque-svg').locator('title')).toHaveText(
    hiBundle.dictionary.chequeSvgTitle,
  );
  await expect(page.getByTestId('cheque-svg').locator('desc')).toHaveText(
    hiBundle.dictionary.chequeSvgDesc,
  );
  await expect(page.getByTestId('cheque-svg').locator('.cheque-svg__sample-mark')).toHaveText(
    hiBundle.dictionary.chequeSampleMark,
  );
  const hiDateName = fixtureField('date').name['hi-IN'];
  await expect(page.locator('#field-btn-date')).toContainText(hiDateName);
  await expect(page.locator('#field-btn-date')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#field-btn-date .cheque-field-btn__selected')).toHaveText(
    hiBundle.dictionary.chequeSelectedLabel,
  );
  await expect(page.getByTestId('cheque-drawn-date').getByTestId('cheque-selected-highlight')).toHaveCount(1);
  const svgText = (await page.getByTestId('cheque-svg').locator('text').allTextContents())
    .join(' ')
    .replace(/\s+/g, ' ');
  expect(svgText).toContain(hiDateName);

  await page.getByRole('button', { name: hiBundle.dictionary.languageEnglish }).click();
  await expect(page.locator('h1')).toHaveText(en.chequeHeading);
  await expect(page.locator('#field-btn-date')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#field-btn-date .cheque-field-btn__selected')).toHaveText(en.chequeSelectedLabel);
  expect(await page.evaluate(() => (window as unknown as { __sameDocument?: string }).__sameDocument)).toBe('kept');
});

test.describe('320px cheque reflow', () => {
  test.use({ viewport: { width: 320, height: 568 } });

  test('fits without horizontal overflow, keeps 44px hotspots and 48px full-width list rows', async ({
    page,
  }) => {
    await openNormal(page);

    const overflow = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
      inner: window.innerWidth,
    }));
    expect(overflow.doc).toBeLessThanOrEqual(overflow.inner);
    expect(overflow.body).toBeLessThanOrEqual(overflow.inner);

    const svgBox = await page.getByTestId('cheque-svg').boundingBox();
    expect(svgBox).not.toBeNull();
    expect(svgBox!.width).toBeLessThanOrEqual(288 + 1);

    const sampleLabel = page.getByTestId('sample-label');
    await expect(sampleLabel).toBeVisible();
    const labelBox = await sampleLabel.boundingBox();
    expect(labelBox).not.toBeNull();
    expect(labelBox!.height).toBeGreaterThan(0);
    expect(labelBox!.width).toBeGreaterThan(0);
    expect(labelBox!.x).toBeGreaterThanOrEqual(0);
    expect(labelBox!.x + labelBox!.width).toBeLessThanOrEqual(320);
    const labelStyle = await sampleLabel.evaluate((element) => {
      const style = getComputedStyle(element);
      return { display: style.display, visibility: style.visibility, opacity: style.opacity };
    });
    expect(labelStyle.display).not.toBe('none');
    expect(labelStyle.visibility).toBe('visible');
    expect(labelStyle.opacity).toBe('1');

    const boxes = await page.evaluate(() =>
      Array.from(document.querySelectorAll('.cheque-hotspot')).map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          field: element.getAttribute('data-field-id')!,
          x: rect.x,
          y: rect.y,
          w: rect.width,
          h: rect.height,
          right: rect.right,
          bottom: rect.bottom,
        };
      }),
    );
    expect(boxes).toHaveLength(8);
    for (const box of boxes) {
      expect(box.w).toBeGreaterThanOrEqual(44);
      expect(box.h).toBeGreaterThanOrEqual(44);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(320);
    }
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        const a = boxes[i];
        const b = boxes[j];
        const overlaps =
          a.x < b.right && a.right > b.x && a.y < b.bottom && a.bottom > b.y;
        expect(overlaps, `${a.field} overlaps ${b.field}`).toBe(false);
      }
    }

    const listBox = await page.locator('.cheque-field-list').boundingBox();
    expect(listBox).not.toBeNull();
    const buttons = page.locator('.cheque-field-btn');
    await expect(buttons).toHaveCount(8);
    let previousBottom: number | null = null;
    for (let index = 0; index < 8; index += 1) {
      const box = await buttons.nth(index).boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(48);
      expect(box!.width).toBeGreaterThanOrEqual(listBox!.width - 1);
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(320);
      if (previousBottom !== null) {
        expect(box!.y - previousBottom).toBeGreaterThanOrEqual(7.5);
      }
      previousBottom = box!.y + box!.height;
    }

    await page.getByTestId('hotspot-crossing').click();
    await expect(page.locator('#field-btn-crossing')).toHaveAttribute('aria-expanded', 'true');
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(sampleLabel).toBeVisible();
    const covered = await sampleLabel.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const target = document.elementFromPoint(
        rect.x + rect.width / 2,
        rect.y + rect.height / 2,
      );
      return target !== null && element.contains(target);
    });
    expect(covered).toBe(true);

    const mainText = await page.locator('main').innerText();
    expect(mainText).not.toMatch(COUNT_COPY);
    expect(mainText).not.toMatch(BANNED_TEXT);
  });
});
