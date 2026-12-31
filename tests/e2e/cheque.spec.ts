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
const brand = JSON.parse(
  readFileSync(path.join(root, 'src', 'config', 'brand.json'), 'utf8'),
) as { name: string };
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

function format(template: string, vars: Record<string, string>): string {
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name: string) =>
    name in vars ? vars[name] : match,
  );
}

const LEAVING_NOTICE = format(en.outboundLeavingNotice, { appName: brand.name });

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

async function installAudio(page: Page, state: Json) {
  await page.addInitScript((value) => {
    (
      window as unknown as { __SAMJHO_TEST_AUDIO__?: unknown }
    ).__SAMJHO_TEST_AUDIO__ = value;
  }, state);
}

async function audioControl(
  page: Page,
  action: 'advance' | 'finish' | 'fail',
  seconds = 0,
) {
  await page.waitForFunction(
    () =>
      Boolean(
        (window as unknown as { __SAMJHO_TEST_AUDIO_CONTROL__?: unknown })
          .__SAMJHO_TEST_AUDIO_CONTROL__,
      ),
  );
  await page.evaluate(
    ({ action: nextAction, seconds: nextSeconds }) => {
      const control = (
        window as unknown as {
          __SAMJHO_TEST_AUDIO_CONTROL__?: {
            advance: (value: number) => void;
            finish: () => void;
            fail: () => void;
          };
        }
      ).__SAMJHO_TEST_AUDIO_CONTROL__;
      if (!control) throw new Error('audio test control is not registered');
      if (nextAction === 'advance') control.advance(nextSeconds);
      else if (nextAction === 'finish') control.finish();
      else control.fail();
    },
    { action, seconds },
  );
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
  await expect(page.locator('main h2')).toHaveText([
    en.chequeFieldsHeading,
    en.checklistSourcesHeading,
  ]);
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
  await expect(page.locator('#tip-heading')).toHaveText(fixtureField('payee').name['en-IN']);
  await expect(page.getByTestId('tip-next')).toHaveAttribute(
    'aria-label',
    format(en.chequeNextFieldName, {
      name: fixtureField('amount-figures').name['en-IN'],
    }),
  );
  await expect(page.locator('main')).not.toContainText(fixtureField('date').text['en-IN']);
  await expect(page.locator('main')).not.toContainText(fixtureField('date').name['en-IN']);
  await expect(page.getByTestId('tip-panel')).not.toContainText(
    fixtureField('date').name['en-IN'],
  );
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
  const enDateName = fixtureField('date').name['en-IN'];
  await expect(page.locator('#tip-heading')).toHaveText(enDateName);
  await expect(page.getByTestId('tip-text')).toHaveText(fixtureField('date').text['en-IN']);
  await expect(page.getByTestId('tip-mistake')).toHaveText(fixtureField('date').mistake['en-IN']);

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

  // The open tip panel swaps copy in place and keeps the same field open.
  const panel = page.locator('#tip-panel');
  await expect(panel).toBeVisible();
  await expect(page.locator('#tip-heading')).toHaveText(hiDateName);
  await expect(panel.locator('.cheque-tip-panel__eyebrow')).toHaveText(
    hiBundle.dictionary.chequeTipEyebrow,
  );
  await expect(page.getByTestId('tip-text')).toHaveText(fixtureField('date').text['hi-IN']);
  await expect(panel.locator('.cheque-tip-mistake__label')).toHaveText(
    hiBundle.dictionary.chequeCommonMistake,
  );
  await expect(page.getByTestId('tip-mistake')).toHaveText(fixtureField('date').mistake['hi-IN']);
  await expect(page.getByTestId('tip-next')).toHaveAttribute(
    'aria-label',
    format(hiBundle.dictionary.chequeNextFieldName, {
      name: fixtureField('payee').name['hi-IN'],
    }),
  );
  await expect(page.getByTestId('tip-next')).toContainText(
    hiBundle.dictionary.chequeNextFieldLabel,
  );
  await expect(page.getByTestId('tip-close')).toHaveText(hiBundle.dictionary.chequeClose);

  const svgText = (await page.getByTestId('cheque-svg').locator('text').allTextContents())
    .join(' ')
    .replace(/\s+/g, ' ');
  expect(svgText).toContain(hiDateName);

  await page.getByRole('button', { name: hiBundle.dictionary.languageEnglish }).click();
  await expect(page.locator('h1')).toHaveText(en.chequeHeading);
  await expect(page.locator('#field-btn-date')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#field-btn-date .cheque-field-btn__selected')).toHaveText(en.chequeSelectedLabel);
  await expect(page.locator('#tip-heading')).toHaveText(enDateName);
  await expect(page.getByTestId('tip-text')).toHaveText(fixtureField('date').text['en-IN']);
  await expect(page.getByTestId('tip-close')).toHaveText(en.chequeClose);
  expect(await page.evaluate(() => (window as unknown as { __sameDocument?: string }).__sameDocument)).toBe('kept');
});

test('tip panel shows verified content, common mistake and OR BEARER guidance from list and hotspots', async ({
  page,
}) => {
  const audioRequests: string[] = [];
  page.on('request', (request) => {
    if (/\/audio\/|\.mp3|\.opus/.test(request.url())) audioRequests.push(request.url());
  });
  await openNormal(page);

  const panel = page.locator('#tip-panel');
  const status = page.locator('#tip-status');
  await expect(panel).toHaveCount(1);
  await expect(panel).toBeHidden();
  await expect(panel.locator('button')).toHaveCount(0);
  await expect(status).toHaveText('');

  // Collapsed panel controls are not in the tab order.
  await page.locator('#field-btn-micr-band').focus();
  await page.keyboard.press('Tab');
  const tabTarget = await page.evaluate(() => ({
    inPanel:
      document.activeElement instanceof Element &&
      document.activeElement.closest('#tip-panel') !== null,
  }));
  expect(tabTarget.inPanel).toBe(false);

  // Open from the list button (keyboard).
  const date = page.locator('#field-btn-date');
  const dateField = fixtureField('date');
  await date.focus();
  await page.keyboard.press('Enter');
  await expect(date).toBeFocused();
  await expect(date).toHaveAttribute('aria-expanded', 'true');
  await expect(panel).toBeVisible();
  await expect(page.locator('#tip-heading')).toHaveText(dateField.name['en-IN']);
  await expect(panel.locator('.cheque-tip-panel__eyebrow')).toHaveText(en.chequeTipEyebrow);
  await expect(page.getByTestId('tip-text')).toHaveText(dateField.text['en-IN']);
  await expect(panel.locator('.cheque-tip-mistake__label')).toHaveText(en.chequeCommonMistake);
  await expect(page.getByTestId('tip-mistake')).toHaveText(dateField.mistake['en-IN']);
  await expect(page.locator('#field-btn-date .cheque-field-btn__selected')).toHaveText(
    en.chequeSelectedLabel,
  );
  await expect(page.locator('.cheque-field-btn__selected')).toHaveCount(1);

  const mistakeStyle = await page.getByTestId('tip-common-mistake').evaluate((element) => {
    const style = getComputedStyle(element);
    return { background: style.backgroundColor, color: style.color };
  });
  expect(mistakeStyle.background).toBe('rgb(255, 224, 102)');
  expect(mistakeStyle.color).toBe('rgb(22, 35, 59)');

  // The panel is not a dialog or live region; the separate status line announces the open.
  const panelSemantics = await panel.evaluate((element) => ({
    role: element.getAttribute('role'),
    ariaLive: element.getAttribute('aria-live'),
    ariaModal: element.getAttribute('aria-modal'),
  }));
  expect(panelSemantics).toEqual({ role: null, ariaLive: null, ariaModal: null });
  await expect(page.locator('[role="dialog"]')).toHaveCount(0);
  await expect(status).toHaveAttribute('role', 'status');
  await expect(status).toHaveAttribute('aria-live', 'polite');
  await expect(status).toHaveText(
    format(en.chequeTipOpened, { name: dateField.name['en-IN'] }),
  );
  await expect(panel.locator('input, textarea, select')).toHaveCount(0);

  // Action row: Listen pill (active manifest), Next field, then Close.
  const actions = page.getByTestId('tip-actions');
  await expect(actions.locator('button')).toHaveCount(3);
  await expect(actions.locator('button').nth(0)).toHaveAttribute('data-testid', 'listen-btn');
  await expect(actions.locator('button').nth(1)).toHaveAttribute('data-testid', 'tip-next');
  await expect(actions.locator('button').nth(2)).toHaveAttribute('data-testid', 'tip-close');
  const listen = page.getByTestId('listen-btn');
  await expect(listen).toContainText('Listen');
  await expect(listen).toContainText('0:12');
  await expect(listen).toHaveAttribute('aria-label', 'Listen to tip — English');
  const next = page.getByTestId('tip-next');
  await expect(next).toContainText(en.chequeNextFieldLabel);
  await expect(next).toHaveAttribute(
    'aria-label',
    format(en.chequeNextFieldName, { name: fixtureField('payee').name['en-IN'] }),
  );
  await expect(next.locator('svg')).toHaveAttribute('aria-hidden', 'true');
  const close = page.getByTestId('tip-close');
  await expect(close).toHaveText(en.chequeClose);
  await expect(page.getByRole('button', { name: en.chequeClose, exact: true })).toHaveCount(1);
  const audio = page.locator('main audio');
  await expect(audio).toHaveCount(1);
  await expect(audio).toHaveAttribute('preload', 'none');
  await expect(audio).toHaveAttribute('aria-hidden', 'true');
  await expect(audio).not.toHaveAttribute('controls', '');
  await expect(audio).not.toHaveAttribute('autoplay', '');
  await expect(audio).toBeHidden();

  const nextBox = await next.boundingBox();
  const closeBox = await close.boundingBox();
  expect(nextBox).not.toBeNull();
  expect(closeBox).not.toBeNull();
  expect(nextBox!.height).toBeGreaterThanOrEqual(48);
  expect(closeBox!.height).toBeGreaterThanOrEqual(48);
  if (Math.abs(nextBox!.y - closeBox!.y) < 1) {
    expect(closeBox!.x - (nextBox!.x + nextBox!.width)).toBeGreaterThanOrEqual(7.5);
  } else {
    expect(closeBox!.y - (nextBox!.y + nextBox!.height)).toBeGreaterThanOrEqual(7.5);
  }

  // No focus trap: tabbing leaves the panel after Close.
  await next.focus();
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await page.keyboard.press('Tab');
  const escapedPanel = await page.evaluate(
    () =>
      document.activeElement instanceof Element &&
      document.activeElement.closest('#tip-panel') === null,
  );
  expect(escapedPanel).toBe(true);

  // Opening from hotspots keeps focus where it was and replaces the same panel.
  await date.focus();
  await page.getByTestId('hotspot-payee').click();
  const payeeField = fixtureField('payee');
  await expect(date).toBeFocused();
  await expect(panel).toHaveCount(1);
  await expect(page.locator('#tip-heading')).toHaveCount(1);
  await expect(page.locator('#tip-heading')).toHaveText(payeeField.name['en-IN']);
  await expect(page.getByTestId('tip-text')).toHaveText(payeeField.text['en-IN']);
  await expect(page.getByTestId('tip-text')).toContainText('Strike out "OR BEARER"');
  await expect(page.getByTestId('tip-mistake')).toHaveText(payeeField.mistake['en-IN']);
  await expect(page.locator('#field-btn-payee')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#field-btn-date')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.cheque-field-btn__selected')).toHaveCount(1);
  await expect(page.locator('#field-btn-payee .cheque-field-btn__selected')).toHaveText(
    en.chequeSelectedLabel,
  );
  await expect(status).toHaveText(
    format(en.chequeTipOpened, { name: payeeField.name['en-IN'] }),
  );

  await page.getByTestId('hotspot-crossing').click();
  const crossingField = fixtureField('crossing');
  await expect(date).toBeFocused();
  await expect(page.locator('#tip-heading')).toHaveText(crossingField.name['en-IN']);
  await expect(page.getByTestId('tip-text')).toHaveText(crossingField.text['en-IN']);
  await expect(page.getByTestId('tip-text')).toContainText('Strike out "OR BEARER"');
  await expect(page.getByTestId('tip-mistake')).toHaveText(crossingField.mistake['en-IN']);
  await expect(page.locator('#field-btn-crossing')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.cheque-field-btn__selected')).toHaveCount(1);
  await expect(status).toHaveText(
    format(en.chequeTipOpened, { name: crossingField.name['en-IN'] }),
  );

  const mainText = await page.locator('main').innerText();
  expect(mainText).not.toMatch(BANNED_TEXT);
  expect(mainText).not.toMatch(COUNT_COPY);
  expect(mainText).not.toMatch(BANK_NAME);
  expect(audioRequests).toEqual([]);
});

test('clicking the already-open field keeps the tip open without re-announcing or stopping audio', async ({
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
  const stops = () =>
    page.evaluate(() => (window as unknown as { __audioStops?: number }).__audioStops ?? 0);

  const date = page.locator('#field-btn-date');
  const status = page.locator('#tip-status');
  const opened = format(en.chequeTipOpened, {
    name: fixtureField('date').name['en-IN'],
  });
  await date.click();
  await expect(page.locator('#tip-panel')).toBeVisible();
  await expect(date).toHaveAttribute('aria-expanded', 'true');
  await expect(status).toHaveText(opened);
  expect(await stops()).toBe(1);

  await date.click();
  await expect(date).toBeFocused();
  await expect(date).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#tip-panel')).toBeVisible();
  await expect(page.locator('#tip-heading')).toHaveText(fixtureField('date').name['en-IN']);
  await expect(page.locator('.cheque-field-btn__selected')).toHaveCount(1);
  await expect(status).toHaveText(opened);
  expect(await stops()).toBe(1);

  await page.keyboard.press('Enter');
  await expect(page.locator('#tip-panel')).toBeVisible();
  await expect(date).toHaveAttribute('aria-expanded', 'true');
  await expect(status).toHaveText(opened);
  expect(await stops()).toBe(1);
});

test('Next field walks every verified field, stops audio each time and focuses Close on the last field', async ({
  page,
}) => {
  const audioRequests: string[] = [];
  page.on('request', (request) => {
    if (/\/audio\/|\.mp3|\.opus/.test(request.url())) audioRequests.push(request.url());
  });
  await openNormal(page);
  await page.evaluate(() => {
    const w = window as unknown as { __audioStops?: number };
    w.__audioStops = 0;
    document.addEventListener('samjho-audio-stop', () => {
      w.__audioStops = (w.__audioStops ?? 0) + 1;
    });
  });
  const stops = () =>
    page.evaluate(() => (window as unknown as { __audioStops?: number }).__audioStops ?? 0);

  await page.locator('#field-btn-date').click();
  await expect(page.locator('#field-btn-date')).toBeFocused();
  const firstNextHandle = await page.getByTestId('tip-next').elementHandle();
  let expectedStops = 1;
  expect(await stops()).toBe(expectedStops);

  for (let index = 1; index < ALL_FIELD_IDS.length; index += 1) {
    const field = fixtureField(ALL_FIELD_IDS[index]);
    const previous = fixtureField(ALL_FIELD_IDS[index - 1]);
    const next = page.getByTestId('tip-next');
    await expect(next).toHaveAttribute(
      'aria-label',
      format(en.chequeNextFieldName, { name: field.name['en-IN'] }),
    );
    await expect(next).toContainText(en.chequeNextFieldLabel);
    await expect(next.locator('svg')).toHaveAttribute('aria-hidden', 'true');
    if (index === 1) await next.focus();
    await expect(next).toBeFocused();
    await page.keyboard.press('Enter');
    expectedStops += 1;

    await expect(page.locator('#tip-heading')).toHaveText(field.name['en-IN']);
    await expect(page.getByTestId('tip-text')).toHaveText(field.text['en-IN']);
    await expect(page.locator(`#field-btn-${field.id}`)).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator(`#field-btn-${previous.id}`)).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    await expect(page.locator('.cheque-field-btn__selected')).toHaveCount(1);
    await expect(
      page.locator(`#field-btn-${field.id} .cheque-field-btn__selected`),
    ).toHaveText(en.chequeSelectedLabel);
    await expect(page.locator('#tip-status')).toHaveText(
      format(en.chequeTipOpened, { name: field.name['en-IN'] }),
    );
    expect(await stops()).toBe(expectedStops);

    if (index === 1 && firstNextHandle) {
      const sameButton = await firstNextHandle.evaluate(
        (element) => element.isConnected && element.getAttribute('data-testid') === 'tip-next',
      );
      expect(sameButton).toBe(true);
    }

    if (index === ALL_FIELD_IDS.length - 1) {
      await expect(page.getByTestId('tip-next')).toHaveCount(0);
      await expect(page.getByTestId('tip-close')).toBeFocused();
    } else {
      await expect(page.getByTestId('tip-next')).toBeFocused();
    }
  }

  await expect(page.locator('main audio')).toHaveCount(1);
  await expect(page.locator('#field-btn-micr-band')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByTestId('listen-btn')).toBeVisible();
  const mainText = await page.locator('main').innerText();
  expect(mainText).toContain('Listen');
  expect(mainText).not.toMatch(BANNED_TEXT);
  expect(mainText).not.toMatch(COUNT_COPY);
  expect(audioRequests).toEqual([]);
});

test('Close and Escape follow the focus, scroll and live-region rules', async ({ page }) => {
  await openNormal(page);
  await page.evaluate(() => {
    const w = window as unknown as { __audioStops?: number };
    w.__audioStops = 0;
    document.addEventListener('samjho-audio-stop', () => {
      w.__audioStops = (w.__audioStops ?? 0) + 1;
    });
  });
  const stops = () =>
    page.evaluate(() => (window as unknown as { __audioStops?: number }).__audioStops ?? 0);
  const panel = page.locator('#tip-panel');
  const status = page.locator('#tip-status');
  const settle = () =>
    page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        }),
    );

  // Escape while focus is on the owning field button.
  const date = page.locator('#field-btn-date');
  await date.focus();
  await page.keyboard.press('Enter');
  await expect(panel).toBeVisible();
  await expect(status).toHaveText(
    format(en.chequeTipOpened, { name: fixtureField('date').name['en-IN'] }),
  );
  await settle();
  await page.evaluate(() => {
    const w = window as unknown as { __scrollApiCalls?: number };
    w.__scrollApiCalls = 0;
    const originalScrollTo = window.scrollTo.bind(window);
    window.scrollTo = ((...args: Parameters<typeof window.scrollTo>) => {
      (w.__scrollApiCalls as number) += 1;
      return originalScrollTo(...args);
    }) as typeof window.scrollTo;
    const originalScrollBy = window.scrollBy.bind(window);
    window.scrollBy = ((...args: Parameters<typeof window.scrollBy>) => {
      (w.__scrollApiCalls as number) += 1;
      return originalScrollBy(...args);
    }) as typeof window.scrollBy;
    const originalScrollIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (
      this: Element,
      ...args: Parameters<Element['scrollIntoView']>
    ) {
      (w.__scrollApiCalls as number) += 1;
      return originalScrollIntoView.apply(this, args);
    };
  });
  const scrollBeforeEscape = await page.evaluate(() => window.scrollY);
  expect(await stops()).toBe(1);
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(date).toBeFocused();
  await expect(date).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.cheque-field-btn__selected')).toHaveCount(0);
  await expect(status).toHaveText('');
  const afterEscapeScroll = await page.evaluate(() => ({
    scrollY: window.scrollY,
    maxScroll: document.documentElement.scrollHeight - window.innerHeight,
    calls: (window as unknown as { __scrollApiCalls?: number }).__scrollApiCalls ?? 0,
  }));
  expect(afterEscapeScroll.scrollY).toBe(
    Math.min(scrollBeforeEscape, afterEscapeScroll.maxScroll),
  );
  expect(afterEscapeScroll.calls).toBe(0);
  expect(await stops()).toBe(2);

  // Escape while focus is inside the panel returns focus to the owning button.
  const payee = page.locator('#field-btn-payee');
  await payee.focus();
  await page.keyboard.press('Enter');
  await expect(panel).toBeVisible();
  await expect(page.locator('#tip-heading')).toHaveText(fixtureField('payee').name['en-IN']);
  await page.getByTestId('tip-next').focus();
  expect(await stops()).toBe(3);
  await settle();
  await page.evaluate(() => {
    (window as unknown as { __scrollApiCalls?: number }).__scrollApiCalls = 0;
  });
  const scrollBeforePanelEscape = await page.evaluate(() => window.scrollY);
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(payee).toBeFocused();
  await expect(payee).toHaveAttribute('aria-expanded', 'false');
  await expect(status).toHaveText('');
  const afterPanelEscape = await page.evaluate(() => ({
    scrollY: window.scrollY,
    maxScroll: document.documentElement.scrollHeight - window.innerHeight,
    calls: (window as unknown as { __scrollApiCalls?: number }).__scrollApiCalls ?? 0,
  }));
  expect(afterPanelEscape.scrollY).toBe(
    Math.min(scrollBeforePanelEscape, afterPanelEscape.maxScroll),
  );
  expect(afterPanelEscape.calls).toBe(0);
  expect(await stops()).toBe(4);

  // Close button while focus is inside the panel returns focus to the owner.
  const crossing = page.locator('#field-btn-crossing');
  await crossing.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#tip-heading')).toHaveText(
    fixtureField('crossing').name['en-IN'],
  );
  const close = page.getByTestId('tip-close');
  expect(await stops()).toBe(5);
  await close.scrollIntoViewIfNeeded();
  await settle();
  await close.focus();
  await settle();
  await page.evaluate(() => {
    (window as unknown as { __scrollApiCalls?: number }).__scrollApiCalls = 0;
  });
  const scrollBeforeClose = await page.evaluate(() => window.scrollY);
  await close.click();
  await expect(panel).toBeHidden();
  await expect(crossing).toBeFocused();
  await expect(crossing).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.cheque-field-btn__selected')).toHaveCount(0);
  await expect(status).toHaveText('');
  const afterClose = await page.evaluate(() => ({
    scrollY: window.scrollY,
    maxScroll: document.documentElement.scrollHeight - window.innerHeight,
    calls: (window as unknown as { __scrollApiCalls?: number }).__scrollApiCalls ?? 0,
  }));
  expect(afterClose.scrollY).toBe(Math.min(scrollBeforeClose, afterClose.maxScroll));
  expect(afterClose.calls).toBe(0);
  expect(await stops()).toBe(6);

  // Escape from another list button closes without moving focus.
  const signature = page.locator('#field-btn-signature');
  await signature.click();
  await expect(page.locator('#tip-heading')).toHaveText(
    fixtureField('signature').name['en-IN'],
  );
  expect(await stops()).toBe(7);
  const other = page.locator('#field-btn-cheque-number');
  await other.focus();
  await settle();
  await page.evaluate(() => {
    (window as unknown as { __scrollApiCalls?: number }).__scrollApiCalls = 0;
  });
  const scrollBeforeListEscape = await page.evaluate(() => window.scrollY);
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(other).toBeFocused();
  await expect(signature).toHaveAttribute('aria-expanded', 'false');
  await expect(status).toHaveText('');
  const afterListEscape = await page.evaluate(() => ({
    scrollY: window.scrollY,
    maxScroll: document.documentElement.scrollHeight - window.innerHeight,
    calls: (window as unknown as { __scrollApiCalls?: number }).__scrollApiCalls ?? 0,
  }));
  expect(afterListEscape.scrollY).toBe(
    Math.min(scrollBeforeListEscape, afterListEscape.maxScroll),
  );
  expect(afterListEscape.calls).toBe(0);
  expect(await stops()).toBe(8);
});

test('opening a tip reveals the panel with one instant scroll only when it is fully off-screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 420 });
  await page.addInitScript(() => {
    const w = window as unknown as { __scrollCalls?: unknown[] };
    w.__scrollCalls = [];
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (
      this: Element,
      arg?: boolean | ScrollIntoViewOptions,
    ) {
      w.__scrollCalls!.push(
        typeof arg === 'object' && arg !== null ? { ...arg } : arg ?? null,
      );
      return original.call(this, arg as never);
    };
  });
  await openNormal(page);

  const date = page.locator('#field-btn-date');
  await date.evaluate((element) => {
    const top = element.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, top);
    (element as HTMLElement).focus({ preventScroll: true });
  });
  const before = await page.evaluate(() => {
    const list = document.querySelector('.cheque-field-list')!.getBoundingClientRect();
    return { scrollY: window.scrollY, listBottom: list.bottom, vh: window.innerHeight };
  });
  expect(before.listBottom).toBeGreaterThanOrEqual(before.vh);

  await page.evaluate(() => {
    (window as unknown as { __scrollCalls?: unknown[] }).__scrollCalls = [];
  });
  await page.keyboard.press('Enter');
  const panel = page.locator('#tip-panel');
  await expect(panel).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const rect = document.querySelector('#tip-panel')!.getBoundingClientRect();
        return rect.top < window.innerHeight && rect.bottom > 0;
      }),
    )
    .toBe(true);

  const after = await page.evaluate(() => {
    const rect = document.querySelector('#tip-panel')!.getBoundingClientRect();
    const heading = document.querySelector('#tip-heading')!.getBoundingClientRect();
    return {
      scrollY: window.scrollY,
      calls: (window as unknown as { __scrollCalls?: unknown[] }).__scrollCalls ?? [],
      activeId:
        document.activeElement instanceof HTMLElement ? document.activeElement.id : null,
      headingTop: heading.top,
      headingBottom: heading.bottom,
      vh: window.innerHeight,
    };
  });
  expect(after.scrollY).toBeGreaterThan(before.scrollY);
  expect(after.calls).toHaveLength(1);
  expect(after.calls[0]).toMatchObject({ behavior: 'auto', block: 'start' });
  expect(JSON.stringify(after.calls[0])).not.toContain('smooth');
  expect(after.activeId).toBe('field-btn-date');
  expect(after.headingTop).toBeGreaterThanOrEqual(0);
  expect(after.headingBottom).toBeLessThanOrEqual(after.vh);

  // Any visible part of the panel means no scroll at all.
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
  );
  const partial = await page.evaluate(() => {
    const panelElement = document.querySelector('#tip-panel')!;
    const topInDoc = panelElement.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, topInDoc - (window.innerHeight - 40));
    const rect = panelElement.getBoundingClientRect();
    return {
      scrollY: window.scrollY,
      top: rect.top,
      bottom: rect.bottom,
      vh: window.innerHeight,
    };
  });
  expect(partial.top).toBeGreaterThan(0);
  expect(partial.top).toBeLessThan(partial.vh);
  expect(partial.bottom).toBeGreaterThan(partial.vh);

  const payee = page.locator('#field-btn-payee');
  await payee.evaluate((element) => (element as HTMLElement).focus({ preventScroll: true }));
  await page.evaluate(() => {
    (window as unknown as { __scrollCalls?: unknown[] }).__scrollCalls = [];
  });
  const beforeSwitch = await page.evaluate(() => window.scrollY);
  await page.keyboard.press('Enter');
  // The selected row marker can change list height; the browser may anchor
  // scroll, but the app must not call any scroll API while the panel is visible.
  expect(beforeSwitch).toBeGreaterThan(0);
  await expect(page.locator('#tip-heading')).toHaveText(fixtureField('payee').name['en-IN']);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
  );
  const afterSwitch = await page.evaluate(() => {
    const rect = document.querySelector('#tip-panel')!.getBoundingClientRect();
    return {
      scrollY: window.scrollY,
      calls: (window as unknown as { __scrollCalls?: unknown[] }).__scrollCalls ?? [],
      activeId:
        document.activeElement instanceof HTMLElement ? document.activeElement.id : null,
      panelTop: rect.top,
      vh: window.innerHeight,
    };
  });
  expect(afterSwitch.calls).toEqual([]);
  expect(afterSwitch.activeId).toBe('field-btn-payee');
  expect(afterSwitch.panelTop).toBeGreaterThan(100);
  expect(afterSwitch.panelTop).toBeLessThan(afterSwitch.vh);
});

test('cheque sources footer shows dynamic count and date, disclosure, leaving notice and offline link notice', async ({
  page,
}) => {
  await openNormal(page);
  const footer = page.getByTestId('sources-footer');
  await expect(footer).toHaveCount(1);
  await expect(footer.locator('h2')).toHaveText(en.checklistSourcesHeading);
  const checkedLine = ((await footer.locator('.sources-checked').textContent()) ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  expect(checkedLine).toBe('Checked 27 Dec 2026 from 1 official sources');
  const checkedTime = footer.locator('.sources-checked time');
  await expect(checkedTime).toHaveAttribute('datetime', '2026-12-27');
  await expect(checkedTime).toHaveText('27 Dec 2026');

  await expect(footer.locator('.leaving-notice')).toHaveCount(1);
  await expect(footer.locator('.leaving-notice')).toHaveText(LEAVING_NOTICE);

  const details = footer.locator('details');
  await expect(details).toHaveCount(1);
  await expect(details).not.toHaveAttribute('open', '');
  await expect(details.locator('summary')).toHaveText(en.checklistViewSources);
  await details.locator('summary').click();
  await expect(details).toHaveAttribute('open', '');

  const entries = details.getByTestId('source-entry');
  await expect(entries).toHaveCount(1);
  await expect(entries.locator('.sources-list__title')).toHaveText(
    'Fixture RBI official page (test only)',
  );
  await expect(entries.locator('.sources-list__publisher')).toContainText(
    'Reserve Bank of India',
  );
  const entry = entries.first();
  await expect(entry.locator('time')).toHaveAttribute('datetime', '2026-12-27');
  await expect(entry.locator('time')).toHaveText('27 Dec 2026');
  const link = entry.locator('a');
  await expect(link).toHaveAttribute('href', 'https://www.rbi.org.in/fixture-test-page');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(link).toContainText('www.rbi.org.in');
  await expect(link).toContainText(en.outboundNote);
  await expect(footer).not.toContainText('cybercrime');
  await expect(footer).not.toContainText('myscheme');
  await expect(footer).not.toContainText('india.gov.in');

  await page.evaluate(() => {
    document.documentElement.setAttribute('data-online', 'false');
  });
  await link.click();
  await expect(page).toHaveURL(/\/cheque$/);
  const notices = entry.locator('[role="status"]');
  await expect(notices).toHaveCount(1);
  await expect(notices.locator('.outbound-offline__text')).toHaveText(
    en.outboundOfflineNotice,
  );
  await expect(notices.locator('.outbound-offline__url')).toHaveText(
    'https://www.rbi.org.in/fixture-test-page',
  );
  await link.click();
  await expect(entry.locator('[role="status"]')).toHaveCount(1);
  await expect(page).toHaveURL(/\/cheque$/);
});

test('cheque sources footer count and list follow the retained verified sources', async ({
  page,
}) => {
  const selection = selectionAt(FIXED_NOW, (compiled) => {
    for (const field of compiled.cheque.fields) {
      field.sourceIds = ['src-fixture-rbi', 'src-fixture-cyber'];
    }
  });
  expect((selection.content as Json).sources.entries).toHaveLength(2);
  await openCheque(page, { selection });
  await expect(page.getByTestId('cheque-page')).toHaveCount(1);
  const footer = page.getByTestId('sources-footer');
  await expect(footer).toHaveCount(1);
  const checkedLine = ((await footer.locator('.sources-checked').textContent()) ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  expect(checkedLine).toBe('Checked 27 Dec 2026 from 2 official sources');
  await footer.locator('details summary').click();
  const entries = footer.getByTestId('source-entry');
  await expect(entries).toHaveCount(2);
  await expect(entries.locator('.sources-list__title')).toHaveText([
    'Fixture RBI official page (test only)',
    'Fixture cybercrime portal page (test only)',
  ]);
  await expect(footer).not.toContainText('myscheme');
});

test('P1 six-field fixture Next chain ends at signature with focus on Close and no copy change', async ({
  page,
}) => {
  await openCheque(page, { selection: selectionAt(FIXED_NOW, makeP1) });
  await expect(page.getByTestId('cheque-page')).toHaveCount(1);
  const p1Ids = ['date', 'payee', 'amount-figures', 'amount-words', 'crossing', 'signature'];
  await page.locator('#field-btn-date').click();
  await expect(page.locator('#tip-heading')).toHaveText(fixtureField('date').name['en-IN']);

  for (let index = 1; index < p1Ids.length; index += 1) {
    const field = fixtureField(p1Ids[index]);
    const next = page.getByTestId('tip-next');
    await expect(next).toHaveAttribute(
      'aria-label',
      format(en.chequeNextFieldName, { name: field.name['en-IN'] }),
    );
    if (index === 1) await next.focus();
    await expect(next).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#tip-heading')).toHaveText(field.name['en-IN']);
    await expect(page.locator(`#field-btn-${field.id}`)).toHaveAttribute('aria-expanded', 'true');
    if (index === p1Ids.length - 1) {
      await expect(page.getByTestId('tip-next')).toHaveCount(0);
      await expect(page.getByTestId('tip-close')).toBeFocused();
    } else {
      await expect(page.getByTestId('tip-next')).toBeFocused();
    }
  }

  await expect(page.locator('#tip-next')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText('Cheque number');
  await expect(page.locator('main')).not.toContainText('MICR');
  const mainText = await page.locator('main').innerText();
  expect(mainText).not.toMatch(COUNT_COPY);
  expect(mainText).not.toMatch(BANNED_TEXT);
});

test('active audio shows one hidden media element, one Listen pill and no autoplay or requests', async ({
  page,
}) => {
  const audioRequests: string[] = [];
  page.on('request', (request) => {
    if (/\/audio\/|\.mp3|\.opus/.test(request.url())) audioRequests.push(request.url());
  });
  await installAudio(page, { simulate: true });
  await openNormal(page);
  await expect(page.locator('html')).toHaveAttribute('data-audio', 'active');
  await expect(page.getByTestId('listen-btn')).toHaveCount(0);
  await expect(page.locator('main audio')).toHaveCount(0);

  await page.locator('#field-btn-date').click();
  await expect(page.locator('#tip-panel')).toBeVisible();

  const listen = page.getByTestId('listen-btn');
  await expect(listen).toBeVisible();
  await expect(listen).toHaveText(format(en.chequeAudioListen, { duration: '0:12' }));
  await expect(listen).toHaveAttribute('aria-label', 'Listen to tip — English');
  await expect(listen).toHaveAttribute('data-listen-state', 'idle');
  await expect(listen).not.toHaveAttribute('aria-busy', 'true');

  const audio = page.locator('main audio');
  await expect(audio).toHaveCount(1);
  await expect(audio).toBeHidden();
  await expect(audio).toHaveAttribute('preload', 'none');
  await expect(audio).toHaveAttribute('aria-hidden', 'true');
  await expect(audio).not.toHaveAttribute('controls', '');
  await expect(audio).not.toHaveAttribute('autoplay', '');
  await expect(audio).not.toHaveAttribute('src');

  const status = page.locator('#audio-status');
  await expect(status).toHaveAttribute('role', 'status');
  await expect(status).toHaveAttribute('aria-live', 'polite');
  await expect(status).toHaveAttribute('aria-atomic', 'true');
  await expect(status).toHaveText('');

  await page.waitForTimeout(400);
  await expect(listen).toHaveText(format(en.chequeAudioListen, { duration: '0:12' }));
  await expect(status).toHaveText('');
  expect(audioRequests).toEqual([]);

  const style = await listen.evaluate((element) => {
    const computed = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return {
      height: rect.height,
      width: rect.width,
      borderRadius: computed.borderTopLeftRadius,
      background: computed.backgroundColor,
      color: computed.color,
      fontVariantNumeric: computed.fontVariantNumeric,
    };
  });
  expect(style.height).toBeGreaterThanOrEqual(48);
  expect(style.width).toBeGreaterThanOrEqual(48);
  expect(Number.parseFloat(style.borderRadius)).toBeGreaterThanOrEqual(999);
  expect(style.background).toBe('rgb(26, 75, 156)');
  expect(style.color).toBe('rgb(255, 255, 255)');
  expect(style.fontVariantNumeric).toContain('tabular-nums');

  const panelText = await page.locator('#tip-panel').innerText();
  for (const raw of [
    'Fixture Owner QA',
    'Fixture Reviewer',
    'Test fixture licence',
    'qaBy',
    'qaOn',
    'scriptHash',
    'licence',
    'durationSec',
    'sizeBytes',
    '/audio/',
  ]) {
    expect(panelText).not.toContain(raw);
  }
  expect(await page.getByRole('button', { name: /stop/i }).count()).toBe(0);
});

test('real audio path requests the clip only when pressed and fails closed on a missing clip', async ({
  page,
}) => {
  const audioRequests: string[] = [];
  page.on('request', (request) => {
    if (/\/audio\/|\.mp3|\.opus/.test(request.url())) audioRequests.push(request.url());
  });
  await openNormal(page);
  await expect(page.locator('html')).toHaveAttribute('data-audio', 'active');
  const sourceRequestsBeforeOpen = audioRequests.length;

  await page.locator('#field-btn-date').click();
  const listen = page.getByTestId('listen-btn');
  await expect(listen).toBeVisible();
  await expect(page.locator('main audio')).toHaveAttribute('preload', 'none');
  await expect(page.locator('main audio')).not.toHaveAttribute('src');
  await page.waitForTimeout(250);
  expect(audioRequests.length).toBe(sourceRequestsBeforeOpen);

  await listen.click();
  await expect
    .poll(() => audioRequests.length, { timeout: 5000 })
    .toBeGreaterThan(sourceRequestsBeforeOpen);
  expect(audioRequests[audioRequests.length - 1]).toContain('/audio/fixture-date-en.mp3');
  await expect(page.locator('#audio-status')).toHaveText(en.chequeAudioStatusFailed);
  await expect(listen).toHaveText(format(en.chequeAudioListen, { duration: '0:12' }));
  await expect(listen).toHaveAttribute('data-listen-state', 'failed');
  await expect(page.getByTestId('audio-notice')).toHaveText(en.chequeAudioFailed);
  await expect(page.getByTestId('tip-text')).toHaveText(fixtureField('date').text['en-IN']);
  await expect(page.locator('main audio')).not.toHaveAttribute('src');
});

test('Listen pill plays, pauses, resumes and finishes with progress text and polite status', async ({
  page,
}) => {
  await installAudio(page, { simulate: true });
  await openNormal(page);
  await page.locator('#field-btn-date').click();
  const listen = page.getByTestId('listen-btn');
  const status = page.locator('#audio-status');

  await listen.focus();
  await page.keyboard.press('Enter');
  await expect(status).toHaveText(format(en.chequeAudioStatusPlaying, { language: 'English' }));
  await expect(listen).toHaveText(format(en.chequeAudioPause, { elapsed: '0:00' }));
  await expect(listen).toHaveAttribute('aria-label', 'Pause tip — English');
  await expect(listen).toHaveAttribute('data-listen-state', 'playing');
  await expect(page.getByTestId('audio-progress')).toHaveCount(1);
  await expect(page.getByTestId('audio-progress')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.getByTestId('audio-progress')).not.toHaveAttribute('role', 'progressbar');
  await expect(page.getByTestId('audio-progress')).not.toHaveAttribute('tabindex');
  await expect(page.getByTestId('audio-progress-text')).toHaveText(
    format(en.chequeAudioProgress, { elapsed: '0:00', total: '0:12' }),
  );
  const progressStyle = await page.getByTestId('audio-progress').evaluate((element) => {
    const style = getComputedStyle(element);
    return { height: style.height, role: element.getAttribute('role') };
  });
  expect(progressStyle.height).toBe('2px');
  expect(progressStyle.role).toBeNull();

  await audioControl(page, 'advance', 3);
  await expect(listen).toHaveText(format(en.chequeAudioPause, { elapsed: '0:03' }));
  await expect(page.getByTestId('audio-progress-text')).toHaveText(
    format(en.chequeAudioProgress, { elapsed: '0:03', total: '0:12' }),
  );
  const fillWidth = await page
    .locator('.cheque-audio__progress-fill')
    .evaluate((element) => (element as HTMLElement).style.width);
  expect(fillWidth).toBe('25%');

  await page.keyboard.press('Space');
  await expect(status).toHaveText(en.chequeAudioStatusPaused);
  await expect(listen).toHaveText(format(en.chequeAudioResume, { elapsed: '0:03' }));
  await expect(listen).toHaveAttribute('aria-label', 'Resume tip — English');
  await expect(listen).toHaveAttribute('data-listen-state', 'paused');
  await expect(page.getByTestId('audio-progress')).toHaveCount(1);
  await expect(page.getByTestId('audio-progress-text')).toHaveText(
    format(en.chequeAudioProgress, { elapsed: '0:03', total: '0:12' }),
  );
  await audioControl(page, 'advance', 5);
  await expect(listen).toHaveText(format(en.chequeAudioResume, { elapsed: '0:03' }));

  await page.keyboard.press('Enter');
  await expect(status).toHaveText(format(en.chequeAudioStatusPlaying, { language: 'English' }));
  await audioControl(page, 'advance', 20);
  await expect(status).toHaveText(en.chequeAudioStatusFinished);
  await expect(listen).toHaveText(en.chequeAudioListenAgain);
  await expect(listen).toHaveAttribute('aria-label', 'Listen again to tip — English');
  await expect(listen).toHaveAttribute('data-listen-state', 'finished');
  await expect(page.getByTestId('audio-progress')).toHaveCount(0);

  await page.keyboard.press('Enter');
  await expect(status).toHaveText(format(en.chequeAudioStatusPlaying, { language: 'English' }));
  await expect(listen).toHaveText(format(en.chequeAudioPause, { elapsed: '0:00' }));
  await expect(page.locator('main audio')).toHaveCount(1);
  expect(await page.getByRole('button', { name: /stop/i }).count()).toBe(0);
});

test('loading state appears only after 300 ms when playback starts slowly', async ({
  page,
}) => {
  await installAudio(page, { simulate: true, loadDelayMs: 700 });
  await openNormal(page);
  await page.locator('#field-btn-date').click();
  const listen = page.getByTestId('listen-btn');
  const status = page.locator('#audio-status');

  await listen.click();
  await expect(listen).toHaveAttribute('data-listen-state', 'starting');
  await expect(status).toHaveText('');
  await page.waitForTimeout(120);
  await expect(listen).not.toHaveAttribute('aria-busy', 'true');
  await expect(listen).toHaveText(format(en.chequeAudioListen, { duration: '0:12' }));

  await expect(listen).toHaveAttribute('aria-busy', 'true');
  await expect(listen).toHaveText(en.chequeAudioLoading);
  await expect(listen).toHaveAttribute('data-listen-state', 'loading');
  await expect(status).toHaveText(en.chequeAudioStatusLoading);
  const loadingStyle = await listen.evaluate((element) => ({
    animationName: getComputedStyle(element).animationName,
    spinner: element.querySelectorAll('[class*="spinner"]').length,
  }));
  expect(loadingStyle.animationName).toBe('none');
  expect(loadingStyle.spinner).toBe(0);
  await expect(page.getByTestId('tip-text')).toBeVisible();

  await expect(status).toHaveText(format(en.chequeAudioStatusPlaying, { language: 'English' }));
  await expect(listen).not.toHaveAttribute('aria-busy', 'true');
  await expect(listen).toHaveText(format(en.chequeAudioPause, { elapsed: '0:00' }));
});

test('fast playback never shows the loading state or loading status', async ({ page }) => {
  await installAudio(page, { simulate: true, loadDelayMs: 60 });
  await openNormal(page);
  await page.locator('#field-btn-date').click();
  await page.evaluate(() => {
    const target = document.querySelector('#audio-status')!;
    const w = window as unknown as { __audioStatusMessages?: string[] };
    w.__audioStatusMessages = [];
    const record = () => {
      const text = (target.textContent ?? '').trim();
      if (text) w.__audioStatusMessages!.push(text);
    };
    new MutationObserver(record).observe(target, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  });
  const listen = page.getByTestId('listen-btn');
  await listen.click();
  await expect(page.locator('#audio-status')).toHaveText(
    format(en.chequeAudioStatusPlaying, { language: 'English' }),
  );
  await page.waitForTimeout(350);
  const messages = await page.evaluate(
    () => (window as unknown as { __audioStatusMessages?: string[] }).__audioStatusMessages ?? [],
  );
  expect(messages).not.toContain(en.chequeAudioStatusLoading);
  expect(messages).not.toContain(en.chequeAudioLoading);
  await expect(listen).toHaveAttribute('data-listen-state', 'playing');
});

test('failed playback returns the pill to Listen with retry copy and a single status region', async ({
  page,
}) => {
  await installAudio(page, { simulate: true, playRejects: true });
  await openNormal(page);
  await page.locator('#field-btn-date').click();
  const listen = page.getByTestId('listen-btn');
  const status = page.locator('#audio-status');

  await listen.click();
  await expect(status).toHaveText(en.chequeAudioStatusFailed);
  await expect(listen).toHaveText(format(en.chequeAudioListen, { duration: '0:12' }));
  await expect(listen).toHaveAttribute('data-listen-state', 'failed');
  await expect(listen).toHaveAttribute('aria-label', 'Listen to tip — English');
  await expect(page.getByTestId('audio-notice')).toHaveText(en.chequeAudioFailed);
  await expect(page.getByTestId('tip-text')).toBeVisible();
  await expect(page.getByTestId('tip-status')).toHaveText(
    format(en.chequeTipOpened, { name: fixtureField('date').name['en-IN'] }),
  );
  await expect(
    page.locator('[role="status"]').filter({ hasText: en.chequeAudioStatusFailed }),
  ).toHaveCount(1);
  await expect(page.getByTestId('audio-progress')).toHaveCount(0);

  await page.evaluate(() => {
    (window as unknown as { __SAMJHO_TEST_AUDIO__: Record<string, unknown> })
      .__SAMJHO_TEST_AUDIO__.playRejects = false;
  });
  await listen.click();
  await expect(status).toHaveText(format(en.chequeAudioStatusPlaying, { language: 'English' }));
  await expect(page.getByTestId('audio-notice')).toHaveCount(0);

  await audioControl(page, 'fail');
  await expect(status).toHaveText(en.chequeAudioStatusFailed);
  await expect(page.getByTestId('audio-notice')).toHaveText(en.chequeAudioFailed);
  await expect(listen).toHaveText(format(en.chequeAudioListen, { duration: '0:12' }));
});

test('offline clips show the saved-offline notice when uncached and play when cached', async ({
  page,
}) => {
  await installAudio(page, { simulate: true, offline: true, cached: false });
  await openNormal(page);
  const date = fixtureField('date');
  await page.locator('#field-btn-date').click();
  const listen = page.getByTestId('listen-btn');
  const status = page.locator('#audio-status');

  await listen.click();
  await expect(status).toHaveText(en.chequeAudioOffline);
  await expect(listen).toHaveText(format(en.chequeAudioListen, { duration: '0:12' }));
  await expect(listen).toHaveAttribute('data-listen-state', 'offline');
  await expect(page.getByTestId('audio-notice')).toHaveText(en.chequeAudioOffline);
  await expect(page.getByTestId('tip-text')).toHaveText(date.text['en-IN']);
  await expect(
    page.locator('[role="status"]').filter({ hasText: en.chequeAudioOffline }),
  ).toHaveCount(1);

  await page.evaluate(() => {
    (window as unknown as { __SAMJHO_TEST_AUDIO__: Record<string, unknown> })
      .__SAMJHO_TEST_AUDIO__.cached = ['/audio/fixture-date-en.mp3'];
  });
  await listen.click();
  await expect(status).toHaveText(format(en.chequeAudioStatusPlaying, { language: 'English' }));
  await expect(page.getByTestId('audio-notice')).toHaveCount(0);

  await page.locator('#field-btn-payee').click();
  await expect(page.locator('#tip-heading')).toHaveText(fixtureField('payee').name['en-IN']);
  const payeeListen = page.getByTestId('listen-btn');
  await payeeListen.click();
  await expect(page.locator('#audio-status')).toHaveText(en.chequeAudioOffline);
  await expect(page.getByTestId('audio-notice')).toHaveText(en.chequeAudioOffline);
});

test('offline cache check reads the Cache API and fails closed when empty', async ({
  page,
}) => {
  await installAudio(page, { simulate: true });
  await openNormal(page);
  await page.locator('#field-btn-date').click();

  await page.evaluate(async () => {
    const cache = await caches.open('samjho-test-audio');
    await cache.put('/audio/fixture-date-en.mp3', new Response('cached-clip'));
  });
  await page.evaluate(() => {
    (window as unknown as { __SAMJHO_TEST_AUDIO__: Record<string, unknown> })
      .__SAMJHO_TEST_AUDIO__.offline = true;
  });
  await page.getByTestId('listen-btn').click();
  await expect(page.locator('#audio-status')).toHaveText(
    format(en.chequeAudioStatusPlaying, { language: 'English' }),
  );

  await page.locator('#field-btn-payee').click();
  await page.getByTestId('listen-btn').click();
  await expect(page.locator('#audio-status')).toHaveText(en.chequeAudioOffline);
  await expect(page.getByTestId('audio-notice')).toHaveText(en.chequeAudioOffline);
});

test('unsupported browser shows the static line and no Listen pill', async ({ page }) => {
  await installAudio(page, { simulate: true, unsupported: true });
  await openNormal(page);
  await page.locator('#field-btn-date').click();
  await expect(page.locator('#tip-panel')).toBeVisible();
  await expect(page.getByTestId('tip-text')).toHaveText(fixtureField('date').text['en-IN']);
  await expect(page.getByTestId('listen-btn')).toHaveCount(0);
  await expect(page.locator('main audio')).toHaveCount(0);
  await expect(page.getByTestId('audio-unsupported')).toHaveText(
    "Audio can't play on this browser. The tip is written above.",
  );
  await expect(page.getByTestId('audio-unsupported')).toBeVisible();
  await expect(page.getByTestId('audio-progress')).toHaveCount(0);
  await expect(page.getByTestId('audio-notice')).toHaveCount(0);
  await expect(page.getByTestId('tip-actions').locator('button')).toHaveCount(2);
  const mainText = await page.locator('main').innerText();
  expect(mainText).not.toMatch(BANNED_TEXT);
  expect(mainText).not.toMatch(COUNT_COPY);
});

test('audio test bridge overrides are ignored outside webdriver', async ({ page }) => {
  await installAudio(page, { simulate: true, unsupported: true });
  await openNormal(page);
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'webdriver', {
      configurable: true,
      get: () => false,
    });
  });
  await page.locator('#field-btn-date').click();
  await expect(page.getByTestId('listen-btn')).toHaveCount(1);
  await expect(page.getByTestId('audio-unsupported')).toHaveCount(0);
  const hasControl = await page.evaluate(
    () =>
      (window as unknown as { __SAMJHO_TEST_AUDIO_CONTROL__?: unknown })
        .__SAMJHO_TEST_AUDIO_CONTROL__ !== undefined,
  );
  expect(hasControl).toBe(false);
});

test('D5 text-only fixture removes every Listen control and audio state', async ({ page }) => {
  const selection = selectionAt(FIXED_NOW, (compiled) => {
    compiled.audio = [];
    compiled.waivers = [
      {
        id: WAIVER_IDS.d5TextOnlyAudio,
        recordedBy: 'Fixture Owner (test only)',
        recordedOn: '2026-12-29',
        note: 'Fixture D5 waiver for tests',
      },
    ];
  });
  await installAudio(page, { simulate: true });
  await openCheque(page, { selection });
  await expect(page.getByTestId('cheque-page')).toHaveCount(1);
  await expect(page.locator('html')).toHaveAttribute('data-audio', 'text-only');
  await page.locator('#field-btn-date').click();
  await expect(page.locator('#tip-panel')).toBeVisible();
  await expect(page.getByTestId('tip-text')).toHaveText(fixtureField('date').text['en-IN']);
  await expect(page.getByTestId('listen-btn')).toHaveCount(0);
  await expect(page.getByTestId('audio-player')).toHaveCount(0);
  await expect(page.getByTestId('audio-status')).toHaveCount(0);
  await expect(page.getByTestId('audio-unsupported')).toHaveCount(0);
  await expect(page.locator('main audio')).toHaveCount(0);
  await expect(page.getByTestId('tip-next')).toBeVisible();
  await expect(page.getByTestId('tip-close')).toBeVisible();
  const mainText = await page.locator('main').innerText();
  expect(mainText).not.toContain('Listen');
  expect(mainText).not.toContain(en.chequeAudioLoading.replace('…', ''));
  expect(mainText).not.toContain(en.chequeAudioUnsupported);
  expect(mainText).not.toContain(en.chequeAudioFailed);
  expect(mainText).not.toContain(en.chequeAudioOffline);
  expect(mainText).not.toMatch(BANNED_TEXT);
  expect(mainText).not.toMatch(COUNT_COPY);
});

test('active audio with a missing field or language clip fails closed without a dead button', async ({
  page,
}) => {
  const content = structuredClone(selectionAt().content as unknown as Json);
  content.audio = content.audio.filter(
    (entry: Json) => !(entry.fieldId === 'date' && entry.lang === 'en'),
  );
  await installAudio(page, { simulate: true });
  await openCheque(page, { content });
  await page.locator('#field-btn-date').click();
  await expect(page.locator('#tip-panel')).toBeVisible();
  await expect(page.getByTestId('tip-text')).toHaveText(fixtureField('date').text['en-IN']);
  await expect(page.getByTestId('listen-btn')).toHaveCount(0);
  await expect(page.locator('main audio')).toHaveCount(0);
  await expect(page.getByTestId('audio-unsupported')).toHaveCount(0);
  await expect(page.getByTestId('tip-next')).toBeVisible();
  await expect(page.getByTestId('tip-close')).toBeVisible();

  await page.getByTestId('tip-next').click();
  await expect(page.locator('#tip-heading')).toHaveText(fixtureField('payee').name['en-IN']);
  await expect(page.getByTestId('listen-btn')).toBeVisible();
  await expect(page.getByTestId('listen-btn')).toHaveText(
    format(en.chequeAudioListen, { duration: '0:12' }),
  );
});

test('active audio with a missing Hinglish clip fails closed in Hindi UI', async ({
  page,
}) => {
  const content = structuredClone(selectionAt().content as unknown as Json);
  content.audio = content.audio.filter(
    (entry: Json) => !(entry.fieldId === 'date' && entry.lang === 'hi'),
  );
  await installHiBundle(page);
  await installAudio(page, { simulate: true });
  await openCheque(page, { content });
  await page
    .getByRole('button', { name: hiBundle.dictionary.languageHindi })
    .click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  await page.locator('#field-btn-date').click();
  await expect(page.locator('#tip-heading')).toHaveText(
    fixtureField('date').name['hi-IN'],
  );
  await expect(page.locator('#tip-panel')).toBeVisible();
  await expect(page.getByTestId('listen-btn')).toHaveCount(0);
  await expect(page.locator('main audio')).toHaveCount(0);
  await expect(page.getByTestId('audio-unsupported')).toHaveCount(0);
  await expect(page.getByTestId('audio-status')).toHaveCount(0);
  await expect(page.getByTestId('tip-next')).toBeVisible();
  await expect(page.getByTestId('tip-close')).toBeVisible();
});

test('language switch stops playback, resets to idle and targets the Hinglish clip', async ({
  page,
}) => {
  await installHiBundle(page);
  await installAudio(page, { simulate: true });
  await openNormal(page);
  await page.locator('#field-btn-date').click();
  await expect(page.locator('main audio')).toHaveAttribute(
    'data-clip-src',
    '/audio/fixture-date-en.mp3',
  );
  await page.getByTestId('listen-btn').click();
  await expect(page.locator('#audio-status')).toHaveText(
    format(en.chequeAudioStatusPlaying, { language: 'English' }),
  );
  await audioControl(page, 'advance', 4);
  await expect(page.getByTestId('listen-btn')).toHaveText(
    format(en.chequeAudioPause, { elapsed: '0:04' }),
  );

  const hindiToggle = page.getByRole('button', { name: hiBundle.dictionary.languageHindi });
  await hindiToggle.click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  await expect(hindiToggle).toBeFocused();
  await expect(page.locator('#field-btn-date')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#tip-panel')).toBeVisible();
  await expect(page.locator('#tip-heading')).toHaveText(fixtureField('date').name['hi-IN']);
  await expect(page.locator('#audio-status')).toHaveText('');
  const listen = page.getByTestId('listen-btn');
  await expect(listen).toHaveText(
    format(hiBundle.dictionary.chequeAudioListen, { duration: '0:12' }),
  );
  await expect(listen).toHaveAttribute(
    'aria-label',
    format(hiBundle.dictionary.chequeAudioListenName, {
      language: hiBundle.dictionary.chequeAudioLanguageHinglish,
    }),
  );
  await expect(listen).toHaveAttribute('data-listen-state', 'idle');
  await expect(page.getByTestId('audio-progress')).toHaveCount(0);
  await expect(page.locator('main audio')).toHaveAttribute(
    'data-clip-src',
    '/audio/fixture-date-hi.mp3',
  );

  await listen.click();
  await expect(page.locator('#audio-status')).toHaveText(
    format(hiBundle.dictionary.chequeAudioStatusPlaying, {
      language: hiBundle.dictionary.chequeAudioLanguageHinglish,
    }),
  );
  await expect(listen).toHaveText(
    format(hiBundle.dictionary.chequeAudioPause, { elapsed: '0:00' }),
  );
});

test('closing, switching field, Next and leaving the page stop and reset audio', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await installAudio(page, { simulate: true });
  await openNormal(page);
  const listen = page.getByTestId('listen-btn');
  const status = page.locator('#audio-status');

  await page.locator('#field-btn-date').click();
  await listen.click();
  await expect(status).toHaveText(format(en.chequeAudioStatusPlaying, { language: 'English' }));
  await audioControl(page, 'advance', 2);
  await page.getByTestId('tip-close').click();
  await expect(page.locator('#tip-panel')).toBeHidden();

  await page.locator('#field-btn-date').click();
  await expect(listen).toHaveText(format(en.chequeAudioListen, { duration: '0:12' }));
  await expect(status).toHaveText('');
  await expect(page.getByTestId('audio-progress')).toHaveCount(0);

  await listen.click();
  await expect(status).toHaveText(format(en.chequeAudioStatusPlaying, { language: 'English' }));
  await audioControl(page, 'advance', 2);
  await page.getByTestId('tip-next').click();
  await expect(page.locator('#tip-heading')).toHaveText(fixtureField('payee').name['en-IN']);
  await expect(listen).toHaveText(format(en.chequeAudioListen, { duration: '0:12' }));
  await expect(status).toHaveText('');
  await expect(page.getByTestId('audio-progress')).toHaveCount(0);
  await expect(page.locator('main audio')).toHaveAttribute(
    'data-clip-src',
    '/audio/fixture-payee-en.mp3',
  );

  await listen.click();
  await expect(status).toHaveText(format(en.chequeAudioStatusPlaying, { language: 'English' }));
  await page.getByTestId('hotspot-crossing').click();
  await expect(page.locator('#tip-heading')).toHaveText(
    fixtureField('crossing').name['en-IN'],
  );
  await expect(listen).toHaveText(format(en.chequeAudioListen, { duration: '0:12' }));
  await expect(status).toHaveText('');
  await expect(listen).toHaveAttribute('data-listen-state', 'idle');

  await listen.click();
  await expect(status).toHaveText(format(en.chequeAudioStatusPlaying, { language: 'English' }));
  await audioControl(page, 'advance', 3);
  await page.getByRole('link', { name: en.navHome, exact: true }).first().click();
  await expect(page.locator('main h1')).toHaveText(en.homeH1);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as unknown as { __SAMJHO_TEST_AUDIO_CONTROL__?: unknown })
            .__SAMJHO_TEST_AUDIO_CONTROL__ === undefined,
      ),
    )
    .toBe(true);
  await expect(page.locator('main audio')).toHaveCount(0);
  expect(pageErrors).toEqual([]);
});

test('P1 six-field fixture renders Listen for every retained field with its effective clip', async ({
  page,
}) => {
  await installAudio(page, { simulate: true });
  await openCheque(page, { selection: selectionAt(FIXED_NOW, makeP1) });
  await expect(page.locator('html')).toHaveAttribute('data-audio', 'active');
  const p1Ids = ['date', 'payee', 'amount-figures', 'amount-words', 'crossing', 'signature'];
  for (const id of p1Ids) {
    await page.locator(`#field-btn-${id}`).click();
    await expect(page.locator('#tip-heading')).toHaveText(fixtureField(id).name['en-IN']);
    const listen = page.getByTestId('listen-btn');
    await expect(listen).toBeVisible();
    await expect(listen).toHaveText(format(en.chequeAudioListen, { duration: '0:12' }));
    await expect(page.locator('main audio')).toHaveAttribute(
      'data-clip-src',
      `/audio/fixture-${id}-en.mp3`,
    );
  }
  await page.getByTestId('listen-btn').click();
  await expect(page.locator('#audio-status')).toHaveText(
    format(en.chequeAudioStatusPlaying, { language: 'English' }),
  );
  const mainText = await page.locator('main').innerText();
  expect(mainText).not.toMatch(COUNT_COPY);
  expect(mainText).not.toMatch(BANNED_TEXT);
});

test('Home and other routes never render audio controls or fetch audio', async ({ page }) => {
  const audioRequests: string[] = [];
  page.on('request', (request) => {
    if (/\/audio\/|\.mp3|\.opus/.test(request.url())) audioRequests.push(request.url());
  });
  for (const route of ['/', '/checklist', '/schemes', '/about']) {
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.locator('main audio')).toHaveCount(0);
    await expect(page.getByTestId('listen-btn')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /listen to tip/i })).toHaveCount(0);
    await expect(page.locator('#audio-status')).toHaveCount(0);
  }
  expect(audioRequests).toEqual([]);
});

test('Listen pill is reachable by Tab, shows focus, and toggles with Space and Enter', async ({
  page,
}) => {
  await installAudio(page, { simulate: true });
  await openNormal(page);
  await page.locator('#field-btn-date').click();
  const listen = page.getByTestId('listen-btn');
  await page.locator('#field-btn-micr-band').focus();
  await page.keyboard.press('Tab');
  await expect(listen).toBeFocused();
  const focusStyle = await listen.evaluate((element) => {
    const style = getComputedStyle(element);
    return { outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth };
  });
  expect(focusStyle.outlineStyle).toBe('solid');
  expect(Number.parseFloat(focusStyle.outlineWidth)).toBeGreaterThanOrEqual(3);

  await page.keyboard.press('Space');
  await expect(listen).toHaveAttribute('data-listen-state', 'playing');
  await expect(page.locator('#audio-status')).toHaveText(
    format(en.chequeAudioStatusPlaying, { language: 'English' }),
  );
  await page.keyboard.press('Enter');
  await expect(listen).toHaveAttribute('data-listen-state', 'paused');
  await expect(page.locator('#audio-status')).toHaveText(en.chequeAudioStatusPaused);
});

test('Listen duration and total progress come from the manifest', async ({ page }) => {
  const selection = selectionAt(FIXED_NOW, (compiled) => {
    const entry = compiled.audio.find(
      (item: Json) => item.fieldId === 'date' && item.lang === 'en',
    );
    entry.durationSec = 38;
  });
  await installAudio(page, { simulate: true });
  await openCheque(page, { selection });
  await page.locator('#field-btn-date').click();
  const listen = page.getByTestId('listen-btn');
  await expect(listen).toHaveText(format(en.chequeAudioListen, { duration: '0:38' }));
  await listen.click();
  await expect(page.locator('#audio-status')).toHaveText(
    format(en.chequeAudioStatusPlaying, { language: 'English' }),
  );
  await expect(page.getByTestId('audio-progress-text')).toHaveText(
    format(en.chequeAudioProgress, { elapsed: '0:00', total: '0:38' }),
  );
  await audioControl(page, 'advance', 2);
  await expect(page.getByTestId('audio-progress-text')).toHaveText(
    format(en.chequeAudioProgress, { elapsed: '0:02', total: '0:38' }),
  );
  await audioControl(page, 'finish');
  await expect(listen).toHaveText(en.chequeAudioListenAgain);
});

test('320px audio states fit without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await installAudio(page, { simulate: true, offline: true, cached: false });
  await openNormal(page);
  await page.locator('#field-btn-date').click();
  const listen = page.getByTestId('listen-btn');
  await listen.click();
  await expect(page.getByTestId('audio-notice')).toHaveText(en.chequeAudioOffline);
  const overflow = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
    inner: window.innerWidth,
  }));
  expect(overflow.doc).toBeLessThanOrEqual(overflow.inner);
  expect(overflow.body).toBeLessThanOrEqual(overflow.inner);
  const box = await listen.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.height).toBeGreaterThanOrEqual(48);
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(320);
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

  test('open tip panel fits 320px with stacked 48px actions and no overflow', async ({
    page,
  }) => {
    await openNormal(page);
    await page.locator('#field-btn-date').click();
    const panel = page.locator('#tip-panel');
    await expect(panel).toBeVisible();
    await expect(page.locator('#tip-heading')).toHaveText(
      fixtureField('date').name['en-IN'],
    );
    await expect(page.getByTestId('tip-text')).toBeVisible();
    await expect(page.getByTestId('tip-mistake')).toBeVisible();

    const overflow = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
      inner: window.innerWidth,
    }));
    expect(overflow.doc).toBeLessThanOrEqual(overflow.inner);
    expect(overflow.body).toBeLessThanOrEqual(overflow.inner);

    const panelBox = await panel.boundingBox();
    expect(panelBox).not.toBeNull();
    expect(panelBox!.x).toBeGreaterThanOrEqual(0);
    expect(panelBox!.x + panelBox!.width).toBeLessThanOrEqual(320);

    const listen = page.getByTestId('listen-btn');
    const next = page.getByTestId('tip-next');
    const close = page.getByTestId('tip-close');
    for (const button of [listen, next, close]) {
      await expect(button).toBeVisible();
      const box = await button.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.width).toBeGreaterThan(0);
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(320);
    }
    const listenBox = await listen.boundingBox();
    const nextBox = await next.boundingBox();
    const closeBox = await close.boundingBox();
    expect(listenBox).not.toBeNull();
    expect(nextBox).not.toBeNull();
    expect(closeBox).not.toBeNull();
    expect(nextBox!.y).toBeGreaterThanOrEqual(listenBox!.y + listenBox!.height + 7.5);
    expect(closeBox!.y).toBeGreaterThanOrEqual(nextBox!.y + nextBox!.height + 7.5);

    const mainText = await page.locator('main').innerText();
    expect(mainText).not.toMatch(COUNT_COPY);
    expect(mainText).not.toMatch(BANNED_TEXT);
  });
});
