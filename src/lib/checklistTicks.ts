// Checklist tick persistence.
//
// Only the ids of currently verified Bag Check items are kept. Stored values
// are JSON arrays of strings in item order; anything else is ignored and the
// stored key is repaired or removed on read. Storage access is wrapped so a
// blocked localStorage never breaks ticking in memory.

export const CHECKLIST_TICKS_STORAGE_KEY = 'samjho:checklist-ticks';

export type StoredTicksParse = {
  ids: string[];
  action: 'keep' | 'rewrite' | 'remove';
};

function uniqueItemOrder(validIds: readonly string[]): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const id of validIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    ordered.push(id);
  }
  return ordered;
}

export function sanitizeTickedIds(
  candidate: readonly unknown[],
  validIds: readonly string[],
): string[] {
  const order = uniqueItemOrder(validIds);
  const allowed = new Set(order);
  const ticked = new Set<string>();
  for (const value of candidate) {
    if (typeof value === 'string' && allowed.has(value)) ticked.add(value);
  }
  return order.filter((id) => ticked.has(id));
}

export function orderTickedIds(
  validIds: readonly string[],
  tickedIds: ReadonlySet<string>,
): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const id of validIds) {
    if (seen.has(id) || !tickedIds.has(id)) continue;
    seen.add(id);
    ordered.push(id);
  }
  return ordered;
}

export function parseStoredChecklistTicks(
  raw: string,
  validIds: readonly string[],
): StoredTicksParse {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ids: [], action: 'remove' };
  }
  if (!Array.isArray(parsed)) {
    return { ids: [], action: 'remove' };
  }
  const ids = sanitizeTickedIds(parsed, validIds);
  if (ids.length === 0) {
    return { ids, action: 'remove' };
  }
  const matchesStored =
    parsed.length === ids.length && parsed.every((value, index) => value === ids[index]);
  return { ids, action: matchesStored ? 'keep' : 'rewrite' };
}

export function readStoredChecklistTicks(validIds: readonly string[]): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CHECKLIST_TICKS_STORAGE_KEY);
    if (raw === null) return [];
    const result = parseStoredChecklistTicks(raw, validIds);
    if (result.action === 'remove') {
      clearStoredChecklistTicks();
      return [];
    }
    if (result.action === 'rewrite') {
      writeStoredChecklistTicks(result.ids);
    }
    return result.ids;
  } catch {
    return [];
  }
}

export function writeStoredChecklistTicks(ids: readonly string[]): void {
  if (typeof window === 'undefined') return;
  try {
    if (ids.length === 0) {
      window.localStorage.removeItem(CHECKLIST_TICKS_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(CHECKLIST_TICKS_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Storage can be blocked; the ticks still work in memory.
  }
}

export function clearStoredChecklistTicks(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(CHECKLIST_TICKS_STORAGE_KEY);
  } catch {
    // Storage can be blocked; clearing memory is handled by the caller.
  }
}
