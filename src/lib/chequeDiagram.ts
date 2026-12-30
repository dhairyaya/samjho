// Fixed geometry for the original schematic cheque drawing and its pointer
// hotspots. Geometry is keyed by the verified field's reading-order slot
// (1-8) so the client bundle carries no draft field identifiers and a P1
// six-field fixture or a runtime-removed field simply leaves its area empty.

export const CHEQUE_BOARD_WIDTH = 640;
export const CHEQUE_BOARD_HEIGHT = 560;
export const CHEQUE_BOARD_HEIGHT_WITHOUT_MICR = 448;

export const CHEQUE_SLOT_MIN = 1;
export const CHEQUE_SLOT_MAX = 8;

export type ChequeRect = {
  x: number;
  y: number;
  w: number;
  h: number;
};

export type ChequeLabelGeometry = {
  x: number;
  baseline: number;
  maxWidth: number;
  maxLines: number;
};

export type ChequeSlotGeometry = {
  hotspot: ChequeRect;
  outline: ChequeRect;
  label: ChequeLabelGeometry;
};

// Reading-order slots: date, payee, amount in figures, amount in words,
// crossing, signature, cheque number, MICR band.
// Every hotspot is at least 178 x 98 viewBox units (width x height). At the
// narrowest supported layout (320 px viewport -> 288 px drawing) 98 units is
// 44.1 CSS px. Adjacent hotspots are separated by at least 12 viewBox units.
export const CHEQUE_GEOMETRY: Readonly<Record<number, ChequeSlotGeometry>> = {
  1: {
    hotspot: { x: 216, y: 10, w: 188, h: 98 },
    outline: { x: 220, y: 16, w: 180, h: 86 },
    label: { x: 228, baseline: 46, maxWidth: 164, maxLines: 2 },
  },
  2: {
    hotspot: { x: 12, y: 120, w: 616, h: 98 },
    outline: { x: 16, y: 126, w: 608, h: 86 },
    label: { x: 24, baseline: 158, maxWidth: 592, maxLines: 2 },
  },
  3: {
    hotspot: { x: 410, y: 230, w: 218, h: 98 },
    outline: { x: 414, y: 236, w: 210, h: 86 },
    label: { x: 424, baseline: 266, maxWidth: 190, maxLines: 2 },
  },
  4: {
    hotspot: { x: 12, y: 230, w: 378, h: 98 },
    outline: { x: 16, y: 236, w: 370, h: 86 },
    label: { x: 24, baseline: 266, maxWidth: 354, maxLines: 2 },
  },
  5: {
    hotspot: { x: 12, y: 10, w: 188, h: 98 },
    outline: { x: 16, y: 16, w: 180, h: 86 },
    label: { x: 54, baseline: 44, maxWidth: 138, maxLines: 2 },
  },
  6: {
    hotspot: { x: 400, y: 340, w: 228, h: 98 },
    outline: { x: 404, y: 346, w: 220, h: 86 },
    label: { x: 414, baseline: 378, maxWidth: 200, maxLines: 2 },
  },
  7: {
    hotspot: { x: 416, y: 10, w: 208, h: 98 },
    outline: { x: 420, y: 16, w: 200, h: 86 },
    label: { x: 430, baseline: 44, maxWidth: 182, maxLines: 2 },
  },
  8: {
    hotspot: { x: 12, y: 450, w: 616, h: 98 },
    outline: { x: 16, y: 456, w: 608, h: 86 },
    label: { x: 24, baseline: 486, maxWidth: 592, maxLines: 2 },
  },
};

export function isChequeSlot(value: unknown): value is number {
  return (
    Number.isInteger(value) &&
    (value as number) >= CHEQUE_SLOT_MIN &&
    (value as number) <= CHEQUE_SLOT_MAX
  );
}

export function getChequeGeometry(slot: number): ChequeSlotGeometry | null {
  if (!isChequeSlot(slot)) return null;
  return CHEQUE_GEOMETRY[slot] ?? null;
}

export function getChequeBoardHeight(slots: Iterable<number>): number {
  for (const slot of slots) {
    if (slot === CHEQUE_SLOT_MAX) return CHEQUE_BOARD_HEIGHT;
  }
  return CHEQUE_BOARD_HEIGHT_WITHOUT_MICR;
}

export function hotspotPercentStyle(
  rect: ChequeRect,
  boardHeight: number,
): {
  left: string;
  top: string;
  width: string;
  height: string;
} {
  const height = boardHeight > 0 ? boardHeight : CHEQUE_BOARD_HEIGHT;
  return {
    left: `${(rect.x / CHEQUE_BOARD_WIDTH) * 100}%`,
    top: `${(rect.y / height) * 100}%`,
    width: `${(rect.w / CHEQUE_BOARD_WIDTH) * 100}%`,
    height: `${(rect.h / height) * 100}%`,
  };
}

export type ChequeLabelLayout = {
  lines: string[];
  fontSize: number;
  lineHeight: number;
  width: number;
  highlight: ChequeRect;
};

function estimateCharWidth(char: string, fontSize: number): number {
  if (char === ' ') return fontSize * 0.3;
  if (/[\u0900-\u097F]/.test(char)) return fontSize * 0.62;
  if (/[ilI1.,:;'|!]/.test(char)) return fontSize * 0.3;
  if (/[mwMW]/.test(char)) return fontSize * 0.86;
  if (/[A-Z]/.test(char)) return fontSize * 0.66;
  return fontSize * 0.55;
}

function estimateTextWidth(text: string, fontSize: number): number {
  let width = 0;
  for (const char of text) width += estimateCharWidth(char, fontSize);
  return width;
}

function wrapWords(text: string, fontSize: number, maxWidth: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';

  const pushBrokenWord = (word: string) => {
    let fragment = '';
    for (const char of word) {
      if (
        fragment.length > 0 &&
        estimateTextWidth(fragment + char, fontSize) > maxWidth
      ) {
        lines.push(fragment);
        fragment = char;
      } else {
        fragment += char;
      }
    }
    if (fragment.length > 0) lines.push(fragment);
  };

  for (const word of words) {
    const candidate = current.length === 0 ? word : `${current} ${word}`;
    if (estimateTextWidth(candidate, fontSize) <= maxWidth) {
      current = candidate;
      continue;
    }
    if (current.length > 0) {
      lines.push(current);
      current = '';
    }
    if (estimateTextWidth(word, fontSize) <= maxWidth) {
      current = word;
    } else {
      pushBrokenWord(word);
    }
  }
  if (current.length > 0) lines.push(current);
  return lines;
}

export function layoutChequeLabel(
  text: string,
  geometry: ChequeSlotGeometry,
): ChequeLabelLayout {
  const clean = text.trim().replace(/\s+/g, ' ');
  const maxWidth = geometry.label.maxWidth;
  let fontSize = 25;
  let lines = [clean];
  for (; fontSize >= 18; fontSize -= 1) {
    lines = wrapWords(clean, fontSize, maxWidth);
    if (lines.length <= geometry.label.maxLines) break;
  }
  fontSize = Math.max(18, fontSize);
  if (lines.length === 0) lines = [clean];

  const lineHeight = fontSize * 1.08;
  let width = 0;
  for (const line of lines) {
    width = Math.max(width, estimateTextWidth(line, fontSize));
  }
  width = Math.min(maxWidth, Math.ceil(width));
  const highlight: ChequeRect = {
    x: geometry.label.x - 4,
    y: geometry.label.baseline - fontSize * 0.86 - 2,
    w: width + 8,
    h: (lines.length - 1) * lineHeight + fontSize * 1.08 + 4,
  };

  return { lines, fontSize, lineHeight, width, highlight };
}

export function rectsOverlap(a: ChequeRect, b: ChequeRect): boolean {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}
